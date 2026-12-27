import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isGiftFreeForUser } from "@/lib/config";
import { dbRepo } from "@/lib/db";
import { hasGiftNameMutation } from "@/lib/validation";

const INSIDE_PROMO = new Date("2026-12-30T12:00:00Z");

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

describe("gift name lock on edit", () => {
  const existing = { senderName: "عمر", recipientName: "مريم" };

  it("allows updates that omit names or keep identical names", () => {
    expect(hasGiftNameMutation(existing, {})).toBe(false);
    expect(hasGiftNameMutation(existing, { senderName: "عمر", recipientName: "مريم" })).toBe(false);
    expect(hasGiftNameMutation(existing, { senderName: "  عمر  ", recipientName: " مريم " })).toBe(false);
  });

  it("blocks changing senderName, recipientName, or both", () => {
    expect(hasGiftNameMutation(existing, { senderName: "أحمد" })).toBe(true);
    expect(hasGiftNameMutation(existing, { recipientName: "سارة" })).toBe(true);
    expect(hasGiftNameMutation(existing, { senderName: "أحمد", recipientName: "سارة" })).toBe(true);
  });
});

describe("persistent free-gift quota across deletion", () => {
  let tmpDir: string;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "fekra-quota-test-"));
    vi.stubEnv("DATABASE_URL", "");
    vi.stubEnv("ALLOW_LOCAL_DEV_STORE", "true");
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("VERCEL", "");
    vi.stubEnv("FEKRA_LOCAL_DB_PATH", path.join(tmpDir, "db.json"));
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it("prevents creating a second free gift after deleting the first free gift", async () => {
    const userId = "11111111-1111-4111-8111-111111111111";
    await dbRepo.ensureProfile(userId, "user@example.com", "user");

    expect(await dbRepo.countUserUsedFreeGiftQuota(userId)).toBe(0);
    expect(isGiftFreeForUser(await dbRepo.countUserUsedFreeGiftQuota(userId), INSIDE_PROMO)).toBe(true);

    // 1. User creates their 1st (free) gift
    const first = await dbRepo.createGiftWithFreeQuota(
      {
        userId,
        templateId: "crimson-seal",
        publicToken: "token-first-gift-123456",
        customSlug: null,
        locale: "ar",
        senderGender: "male",
        recipientGender: "female",
        senderName: "عمر",
        recipientName: "مريم",
        publicPreviewTitle: "وصلتك هدية خاصة",
        secretWordHash: null,
        secretWordHint: null,
        unlockAt: null,
        payload: basePayload,
        songRef: null,
        expiresAt: null,
      },
      1
    );
    expect(first.usedFreeSlot).toBe(true);
    expect(first.gift.status).toBe("active");
    expect(first.gift.tier).toBe("free");

    // 2. User deletes that free gift
    await dbRepo.deleteGiftHard(first.gift.id);
    expect(await dbRepo.countUserPublishedOrPendingGifts(userId)).toBe(0);

    // 3. Free quota MUST still be exhausted
    const usedAfterDelete = await dbRepo.countUserUsedFreeGiftQuota(userId);
    expect(usedAfterDelete).toBe(1);
    expect(isGiftFreeForUser(usedAfterDelete, INSIDE_PROMO)).toBe(false);

    // 4. Attempting to create another gift MUST require payment
    const second = await dbRepo.createGiftWithFreeQuota(
      {
        userId,
        templateId: "crimson-seal",
        publicToken: "token-second-gift-654321",
        customSlug: null,
        locale: "ar",
        senderGender: "male",
        recipientGender: "female",
        senderName: "عمر",
        recipientName: "سارة",
        publicPreviewTitle: "وصلتك هدية خاصة",
        secretWordHash: null,
        secretWordHint: null,
        unlockAt: null,
        payload: basePayload,
        songRef: null,
        expiresAt: null,
      },
      1
    );
    expect(second.usedFreeSlot).toBe(false);
    expect(second.gift.status).toBe("pending_payment");
    expect(second.gift.tier).toBe("basic");
    expect(second.gift.currency).toBe("EGP");
  });

  it("marks free quota as used when deleting a legacy free gift", async () => {
    const userId = "22222222-2222-4222-8222-222222222222";
    await dbRepo.ensureProfile(userId, "legacy@example.com", "user");

    const legacyGift = await dbRepo.createGift({
      userId,
      templateId: "crimson-seal",
      publicToken: "token-legacy-gift-123456",
      customSlug: null,
      status: "active",
      tier: "free",
      currency: null,
      locale: "ar",
      senderGender: "male",
      recipientGender: "female",
      senderName: "عمر",
      recipientName: "مريم",
      publicPreviewTitle: "وصلتك هدية خاصة",
      secretWordHash: null,
      secretWordHint: null,
      unlockAt: null,
      payload: basePayload,
      songRef: null,
      expiresAt: null,
      publishedAt: new Date().toISOString(),
    });

    await dbRepo.deleteGiftHard(legacyGift.id);
    expect(await dbRepo.getProfileFreeGiftsUsed(userId)).toBe(1);
    expect(await dbRepo.claimFreeGiftSlot(userId, 1)).toBe(false);
  });
});
