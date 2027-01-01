import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runStorageCleanup } from "@/lib/cleanup";
import { dbRepo } from "@/lib/db";
import { buildOrderTelegramMessage } from "@/lib/notifications";
import { createOrderSchema } from "@/lib/validation";

const basePayload = {
  letterTitle: "رسالة من قلبي",
  letterBody: "كل سنة وانت طيب",
  counterEnabled: false,
  counterLabel: "",
  counterDate: null,
  revealWord: "",
  scratchEnabled: false,
  scratchTitle: "",
  scratchText: "",
  scratchImageMediaId: null,
  finalEnabled: false,
  finalTitle: "",
  finalMessage: "",
  reasons: [],
  externalSongUrl: null,
  showViralFooter: true,
  voiceNoteMediaId: null,
  photos: [],
};

const baseGiftInput = (userId: string, token: string) => ({
  userId,
  templateId: "crimson-seal",
  publicToken: token,
  customSlug: null,
  locale: "ar" as const,
  senderGender: "male" as const,
  recipientGender: "female" as const,
  senderName: "كريم",
  recipientName: "نور",
  publicPreviewTitle: "وصلتك هدية خاصة",
  secretWordHash: null,
  secretWordHint: null,
  unlockAt: null,
  payload: basePayload,
  songRef: null,
  expiresAt: null,
});

describe("prepaid pay-first orders lifecycle", () => {
  let tmpDir: string;
  let dbPath: string;
  const userId = "44444444-4444-4444-8444-444444444444";

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "fekra-prepaid-test-"));
    dbPath = path.join(tmpDir, "db.json");
    vi.stubEnv("DATABASE_URL", "");
    vi.stubEnv("ALLOW_LOCAL_DEV_STORE", "true");
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("VERCEL", "");
    vi.stubEnv("FEKRA_LOCAL_DB_PATH", dbPath);
    await dbRepo.ensureProfile(userId, "customer@example.com", "user");
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it("blocks gift creation until admin approves prepaid receipt, then consumes credit atomically once", async () => {
    const receipt = await dbRepo.createMedia({
      giftId: null,
      ownerId: userId,
      kind: "payment_receipt",
      storageKey: "uploads/prepaid-receipt-1.webp",
      mimeType: "image/webp",
      byteSize: 4096,
      durationSec: null,
      caption: null,
      revealChar: null,
      sortOrder: 0,
    });

    // 1. User uploads prepaid receipt before creating any gift
    const order = await dbRepo.createOrder({
      userId,
      giftId: null,
      payerEmail: "customer@example.com",
      amountEgp: 50,
      provider: "instapay",
      senderRef: "01012345678",
      receiptMediaId: receipt.id,
    });

    expect(order.giftId).toBeNull();
    expect(order.status).toBe("pending_review");
    expect(await dbRepo.isReceiptMediaUsedInOrder(receipt.id)).toBe(true);

    // State shows pending review, 0 approved credits
    const pendingState = await dbRepo.getUserPrepaidOrderState(userId);
    expect(pendingState.approvedCreditsCount).toBe(0);
    expect(pendingState.pendingOrder?.id).toBe(order.id);
    expect(pendingState.latestRejectedOrder).toBeNull();

    // 2. Trying to create a gift before admin approves MUST return null
    const blockedAttempt = await dbRepo.createGiftWithPrepaidOrder(
      baseGiftInput(userId, "tok-blocked-before-approval")
    );
    expect(blockedAttempt).toBeNull();

    // 3. Admin overview exposes the prepaid order even without a gift
    const overview = await dbRepo.getAdminOverview();
    expect(overview.pendingOrders).toHaveLength(1);
    expect(overview.pendingOrders[0].isPrepaid).toBe(true);
    expect(overview.pendingOrders[0].payerEmail).toBe("customer@example.com");

    // 4. Admin confirms transfer
    await dbRepo.reviewOrder(order.id, "approved");

    const approvedState = await dbRepo.getUserPrepaidOrderState(userId);
    expect(approvedState.approvedCreditsCount).toBe(1);
    expect(approvedState.pendingOrder).toBeNull();

    // 5. User creates gift -> consumes credit, activates gift immediately, links order & receipt
    const created = await dbRepo.createGiftWithPrepaidOrder(
      baseGiftInput(userId, "tok-paid-gift-1")
    );
    expect(created).not.toBeNull();
    expect(created!.gift.status).toBe("active");
    expect(created!.gift.tier).toBe("basic");
    expect(created!.gift.currency).toBe("EGP");
    expect(created!.orderId).toBe(order.id);

    const updatedOrder = await dbRepo.getOrderById(order.id);
    expect(updatedOrder?.giftId).toBe(created!.gift.id);

    const updatedReceipt = await dbRepo.getMediaById(receipt.id);
    expect(updatedReceipt?.giftId).toBe(created!.gift.id);

    // 6. Credit is exhausted — second creation MUST fail (no double-spend)
    const afterUseState = await dbRepo.getUserPrepaidOrderState(userId);
    expect(afterUseState.approvedCreditsCount).toBe(0);

    const secondAttempt = await dbRepo.createGiftWithPrepaidOrder(
      baseGiftInput(userId, "tok-double-spend-attempt")
    );
    expect(secondAttempt).toBeNull();
  });

  it("handles rejection, re-upload, hard-delete, and scheduled cleanup for prepaid orders", async () => {
    const r1 = await dbRepo.createMedia({
      giftId: null,
      ownerId: userId,
      kind: "payment_receipt",
      storageKey: "uploads/prepaid-rej-1.webp",
      mimeType: "image/webp",
      byteSize: 2000,
      durationSec: null,
      caption: null,
      revealChar: null,
      sortOrder: 0,
    });
    const o1 = await dbRepo.createOrder({
      userId,
      giftId: null,
      payerEmail: "customer@example.com",
      amountEgp: 50,
      provider: "vodafone_cash",
      senderRef: null,
      receiptMediaId: r1.id,
    });

    await dbRepo.reviewOrder(o1.id, "rejected", "الإيصال مقصوص");

    const rejectedState = await dbRepo.getUserPrepaidOrderState(userId);
    expect(rejectedState.latestRejectedOrder?.id).toBe(o1.id);
    expect(rejectedState.latestRejectedOrder?.adminNote).toBe("الإيصال مقصوص");

    // Hard-delete fake prepaid order removes order and its receipt
    const deletedKeys = await dbRepo.deleteOrderHard(o1.id);
    expect(deletedKeys).toEqual([r1.storageKey]);
    expect(await dbRepo.getOrderById(o1.id)).toBeNull();
    expect(await dbRepo.getMediaById(r1.id)).toBeNull();

    // Cleanup removes old rejected prepaid orders while protecting pending & approved prepaid orders
    const rOldRej = await dbRepo.createMedia({
      giftId: null,
      ownerId: userId,
      kind: "payment_receipt",
      storageKey: "uploads/prepaid-old-rej.webp",
      mimeType: "image/webp",
      byteSize: 2100,
      durationSec: null,
      caption: null,
      revealChar: null,
      sortOrder: 0,
    });
    const oOldRej = await dbRepo.createOrder({
      userId,
      giftId: null,
      payerEmail: "customer@example.com",
      amountEgp: 50,
      provider: "instapay",
      senderRef: null,
      receiptMediaId: rOldRej.id,
    });
    await dbRepo.reviewOrder(oOldRej.id, "rejected", "غير واضح");

    const rApproved = await dbRepo.createMedia({
      giftId: null,
      ownerId: userId,
      kind: "payment_receipt",
      storageKey: "uploads/prepaid-approved.webp",
      mimeType: "image/webp",
      byteSize: 2200,
      durationSec: null,
      caption: null,
      revealChar: null,
      sortOrder: 0,
    });
    const oApproved = await dbRepo.createOrder({
      userId,
      giftId: null,
      payerEmail: "customer@example.com",
      amountEgp: 50,
      provider: "instapay",
      senderRef: null,
      receiptMediaId: rApproved.id,
    });
    await dbRepo.reviewOrder(oApproved.id, "approved");

    // Backdate both orders to 12 hours ago
    const twelveHoursAgo = new Date(Date.now() - 12 * 3600_000).toISOString();
    const raw = JSON.parse(await fs.readFile(dbPath, "utf-8"));
    for (const o of raw.orders) {
      o.createdAt = twelveHoursAgo;
      o.reviewedAt = twelveHoursAgo;
    }
    await fs.writeFile(dbPath, JSON.stringify(raw, null, 2), "utf-8");

    const cleanup = await runStorageCleanup(6);
    expect(cleanup.deletedRejectedPrepaidOrders).toBe(1);
    expect(cleanup.deletedStorageFiles).toBe(1);
    expect(await dbRepo.getOrderById(oOldRej.id)).toBeNull();
    expect(await dbRepo.getMediaById(rOldRej.id)).toBeNull();
    // Approved prepaid order & its receipt MUST stay intact
    expect(await dbRepo.getOrderById(oApproved.id)).not.toBeNull();
    expect(await dbRepo.getMediaById(rApproved.id)).not.toBeNull();
  });

  it("validates prepaid order schema and builds prepaid Telegram notification", () => {
    const validPrepaid = createOrderSchema.safeParse({
      provider: "instapay",
      receiptMediaId: "55555555-5555-4555-8555-555555555555",
      senderRef: "01000000000",
    });
    expect(validPrepaid.success).toBe(true);

    const msg = buildOrderTelegramMessage({
      orderId: "abcdef12-0000-4000-8000-000000000000",
      amountEgp: 50,
      provider: "vodafone_cash",
      senderRef: "01099999999",
      userEmail: "buyer@example.com",
      isPrepaid: true,
    });
    expect(msg).toContain("طلب دفع مسبق جديد");
    expect(msg).toContain("buyer@example.com");
    expect(msg).toContain("50 ج.م");
  });
});
