import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runStorageCleanup } from "@/lib/cleanup";
import { dbRepo } from "@/lib/db";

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

async function patchLocalDb(
  dbPath: string,
  mutator: (db: {
    gifts: Array<{ id: string; createdAt: string }>;
    orders: Array<{ id: string; createdAt: string; reviewedAt: string | null }>;
    media: Array<{ id: string; createdAt: string }>;
  }) => void
) {
  const raw = await fs.readFile(dbPath, "utf-8");
  const parsed = JSON.parse(raw);
  mutator(parsed);
  await fs.writeFile(dbPath, JSON.stringify(parsed, null, 2), "utf-8");
}

describe("rejected order hard-delete and abandoned storage cleanup", () => {
  let tmpDir: string;
  let dbPath: string;
  const userId = "33333333-3333-4333-8333-333333333333";

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "fekra-cleanup-test-"));
    dbPath = path.join(tmpDir, "db.json");
    vi.stubEnv("DATABASE_URL", "");
    vi.stubEnv("ALLOW_LOCAL_DEV_STORE", "true");
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("VERCEL", "");
    vi.stubEnv("FEKRA_LOCAL_DB_PATH", dbPath);
    await dbRepo.ensureProfile(userId, "buyer@example.com", "user");
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  async function createPendingGiftWithReceipt(tokenSuffix: string) {
    const gift = await dbRepo.createGift({
      userId,
      templateId: "crimson-seal",
      publicToken: `tok-${tokenSuffix}`,
      customSlug: null,
      status: "pending_payment",
      tier: "basic",
      currency: "EGP",
      locale: "ar",
      senderGender: "male",
      recipientGender: "female",
      senderName: "أحمد",
      recipientName: "سلمى",
      publicPreviewTitle: "وصلتك هدية خاصة",
      secretWordHash: null,
      secretWordHint: null,
      unlockAt: null,
      payload: basePayload,
      songRef: null,
      expiresAt: null,
      publishedAt: null,
    });

    const photo = await dbRepo.createMedia({
      giftId: gift.id,
      ownerId: userId,
      kind: "photo",
      storageKey: `uploads/${tokenSuffix}-photo.webp`,
      mimeType: "image/webp",
      byteSize: 5000,
      durationSec: null,
      caption: null,
      revealChar: null,
      sortOrder: 0,
    });

    const receipt = await dbRepo.createMedia({
      giftId: gift.id,
      ownerId: userId,
      kind: "payment_receipt",
      storageKey: `uploads/${tokenSuffix}-receipt.webp`,
      mimeType: "image/webp",
      byteSize: 3000,
      durationSec: null,
      caption: null,
      revealChar: null,
      sortOrder: 0,
    });

    const order = await dbRepo.createOrder({
      userId,
      giftId: gift.id,
      amountEgp: 50,
      provider: "instapay",
      senderRef: "01000000000",
      receiptMediaId: receipt.id,
    });

    return { gift, photo, receipt, order };
  }

  it("hard-deletes gift, order, photo, and receipt media together when rejecting a fake order", async () => {
    const { gift, photo, receipt, order } = await createPendingGiftWithReceipt("fake1");

    const foundOrder = await dbRepo.getOrderById(order.id);
    expect(foundOrder?.giftId).toBe(gift.id);

    const storageKeys = await dbRepo.deleteGiftHard(gift.id);
    expect(storageKeys.sort()).toEqual([photo.storageKey, receipt.storageKey].sort());

    expect(await dbRepo.getGiftById(gift.id)).toBeNull();
    expect(await dbRepo.getOrderById(order.id)).toBeNull();
    expect(await dbRepo.getMediaById(photo.id)).toBeNull();
    expect(await dbRepo.getMediaById(receipt.id)).toBeNull();
  });

  it("cleans up old rejected gifts and no-order gifts while protecting recent rejections and pending reviews", async () => {
    const tenHoursAgo = new Date(Date.now() - 10 * 3600_000).toISOString();
    const oneHourAgo = new Date(Date.now() - 1 * 3600_000).toISOString();

    // 1. Old rejected gift (rejected 10h ago) -> SHOULD be deleted
    const oldRejected = await createPendingGiftWithReceipt("old-rej");
    await dbRepo.reviewOrder(oldRejected.order.id, "rejected", "إيصال وهمي");

    // 2. Recently rejected gift (created 10h ago, rejected 1h ago) -> MUST NOT be deleted yet
    const recentRejected = await createPendingGiftWithReceipt("recent-rej");
    await dbRepo.reviewOrder(recentRejected.order.id, "rejected", "الصورة غير واضحة");

    // 3. Old gift with pending_review order -> MUST NOT be deleted
    const underReview = await createPendingGiftWithReceipt("pending-rev");

    // 4. Old gift with old rejected order AND new pending_review order -> MUST NOT be deleted
    const reuploaded = await createPendingGiftWithReceipt("reuploaded");
    await dbRepo.reviewOrder(reuploaded.order.id, "rejected", "أعد الرفع");
    const newReceipt = await dbRepo.createMedia({
      giftId: reuploaded.gift.id,
      ownerId: userId,
      kind: "payment_receipt",
      storageKey: "uploads/reuploaded-receipt-2.webp",
      mimeType: "image/webp",
      byteSize: 3100,
      durationSec: null,
      caption: null,
      revealChar: null,
      sortOrder: 1,
    });
    const reuploadedOrder2 = await dbRepo.createOrder({
      userId,
      giftId: reuploaded.gift.id,
      amountEgp: 50,
      provider: "vodafone_cash",
      senderRef: "01011111111",
      receiptMediaId: newReceipt.id,
    });

    // 5. Old unsubmitted orphan receipt -> SHOULD be deleted
    const orphanReceipt = await dbRepo.createMedia({
      giftId: null,
      ownerId: userId,
      kind: "payment_receipt",
      storageKey: "uploads/orphan-receipt.webp",
      mimeType: "image/webp",
      byteSize: 2000,
      durationSec: null,
      caption: null,
      revealChar: null,
      sortOrder: 0,
    });

    // Backdate timestamps directly in local test store
    await patchLocalDb(dbPath, (db) => {
      for (const g of db.gifts) {
        g.createdAt = tenHoursAgo;
      }
      for (const o of db.orders) {
        if (o.id === oldRejected.order.id) {
          o.createdAt = tenHoursAgo;
          o.reviewedAt = tenHoursAgo;
        } else if (o.id === recentRejected.order.id) {
          o.createdAt = tenHoursAgo;
          o.reviewedAt = oneHourAgo;
        } else if (o.id === underReview.order.id) {
          o.createdAt = tenHoursAgo;
        } else if (o.id === reuploaded.order.id) {
          o.createdAt = tenHoursAgo;
          o.reviewedAt = tenHoursAgo;
        } else if (o.id === reuploadedOrder2.id) {
          o.createdAt = oneHourAgo;
        }
      }
      for (const m of db.media) {
        if (m.id === orphanReceipt.id) {
          m.createdAt = tenHoursAgo;
        }
      }
    });

    const result = await runStorageCleanup(6);

    expect(result.deletedPendingGifts).toBe(1);
    expect(result.deletedOrphans).toBe(1);
    // 2 files from oldRejected (photo + receipt) + 1 orphan receipt = 3
    expect(result.deletedStorageFiles).toBe(3);

    // Deleted
    expect(await dbRepo.getGiftById(oldRejected.gift.id)).toBeNull();
    expect(await dbRepo.getOrderById(oldRejected.order.id)).toBeNull();
    expect(await dbRepo.getMediaById(oldRejected.photo.id)).toBeNull();
    expect(await dbRepo.getMediaById(oldRejected.receipt.id)).toBeNull();
    expect(await dbRepo.getMediaById(orphanReceipt.id)).toBeNull();

    // Preserved
    expect(await dbRepo.getGiftById(recentRejected.gift.id)).not.toBeNull();
    expect(await dbRepo.getGiftById(underReview.gift.id)).not.toBeNull();
    expect(await dbRepo.getGiftById(reuploaded.gift.id)).not.toBeNull();
  });

  it("immediate cleanup (0h) removes all pending gifts without pending_review while keeping fresh <15m orphans", async () => {
    const twentyMinAgo = new Date(Date.now() - 20 * 60_000).toISOString();

    // Fresh pending_payment gift with no order (just created) -> deleted in immediate mode
    const freshNoOrder = await dbRepo.createGift({
      userId,
      templateId: "crimson-seal",
      publicToken: "tok-fresh-no-order",
      customSlug: null,
      status: "pending_payment",
      tier: "basic",
      currency: "EGP",
      locale: "ar",
      senderGender: "male",
      recipientGender: "female",
      senderName: "أحمد",
      recipientName: "سلمى",
      publicPreviewTitle: "وصلتك هدية خاصة",
      secretWordHash: null,
      secretWordHint: null,
      unlockAt: null,
      payload: basePayload,
      songRef: null,
      expiresAt: null,
      publishedAt: null,
    });

    // Pending_review gift -> MUST remain protected even in immediate mode!
    const underReview = await createPendingGiftWithReceipt("imm-review");

    // Old orphan (20 min ago) -> deleted; fresh orphan (just uploaded) -> protected!
    const oldOrphan = await dbRepo.createMedia({
      giftId: null,
      ownerId: userId,
      kind: "photo",
      storageKey: "uploads/old-orphan.webp",
      mimeType: "image/webp",
      byteSize: 1000,
      durationSec: null,
      caption: null,
      revealChar: null,
      sortOrder: 0,
    });
    const freshOrphan = await dbRepo.createMedia({
      giftId: null,
      ownerId: userId,
      kind: "photo",
      storageKey: "uploads/fresh-orphan.webp",
      mimeType: "image/webp",
      byteSize: 1000,
      durationSec: null,
      caption: null,
      revealChar: null,
      sortOrder: 0,
    });

    await patchLocalDb(dbPath, (db) => {
      for (const m of db.media) {
        if (m.id === oldOrphan.id) m.createdAt = twentyMinAgo;
      }
    });

    const result = await runStorageCleanup(0, { orphanMinAgeMinutes: 15 });
    expect(result.deletedPendingGifts).toBe(1);
    expect(result.deletedOrphans).toBe(1);
    expect(await dbRepo.getGiftById(freshNoOrder.id)).toBeNull();
    expect(await dbRepo.getGiftById(underReview.gift.id)).not.toBeNull();
    expect(await dbRepo.getMediaById(oldOrphan.id)).toBeNull();
    expect(await dbRepo.getMediaById(freshOrphan.id)).not.toBeNull();
  });
});
