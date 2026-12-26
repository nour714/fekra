import { describe, expect, it } from "vitest";
import { findRemovedGiftMedia, removeMediaIdFromPayload } from "@/lib/media-cleanup";
import type { GiftMediaRecord } from "@/lib/db/types";
import type { GiftPayload } from "@/lib/validation";

const basePayload: GiftPayload = {
  letterTitle: "رسالة من القلب",
  letterBody: "رسالة طويلة جميلة للاختبار",
  counterEnabled: false,
  counterLabel: "",
  counterDate: null,
  revealWord: "بحبك",
  scratchEnabled: false,
  scratchTitle: "",
  scratchText: "",
  scratchImageMediaId: "m-scratch",
  finalEnabled: true,
  finalTitle: "شكراً",
  finalMessage: "أحبك",
  reasons: [],
  externalSongUrl: "",
  showViralFooter: true,
  voiceNoteMediaId: "m-voice",
  photos: [
    { mediaId: "m-1", caption: "أول صورة", revealChar: "ب" },
    { mediaId: "m-2", caption: "ثاني صورة", revealChar: "ح" },
  ],
};

describe("media-cleanup helpers", () => {
  it("removes a deleted photo mediaId from payload without touching other photos", () => {
    const res = removeMediaIdFromPayload(basePayload, "m-1");
    expect(res.changed).toBe(true);
    expect(res.payload.photos).toHaveLength(1);
    expect(res.payload.photos[0].mediaId).toBe("m-2");
    expect(res.payload.voiceNoteMediaId).toBe("m-voice");
  });

  it("clears voiceNoteMediaId or scratchImageMediaId when deleted", () => {
    const voiceRes = removeMediaIdFromPayload(basePayload, "m-voice");
    expect(voiceRes.changed).toBe(true);
    expect(voiceRes.payload.voiceNoteMediaId).toBeNull();

    const scratchRes = removeMediaIdFromPayload(basePayload, "m-scratch");
    expect(scratchRes.changed).toBe(true);
    expect(scratchRes.payload.scratchImageMediaId).toBeNull();
  });

  it("returns changed=false when mediaId is not referenced", () => {
    const res = removeMediaIdFromPayload(basePayload, "nonexistent");
    expect(res.changed).toBe(false);
    expect(res.payload).toBe(basePayload);
  });

  it("finds unreferenced gift media while never removing payment receipts", () => {
    const attached: GiftMediaRecord[] = [
      {
        id: "m-1",
        giftId: "g-1",
        ownerId: "u-1",
        kind: "photo",
        storageKey: "photos/1.webp",
        mimeType: "image/webp",
        byteSize: 1000,
        durationSec: null,
        caption: null,
        revealChar: null,
        sortOrder: 0,
        createdAt: "2026-12-26T00:00:00Z",
      },
      {
        id: "m-2",
        giftId: "g-1",
        ownerId: "u-1",
        kind: "photo",
        storageKey: "photos/2.webp",
        mimeType: "image/webp",
        byteSize: 1000,
        durationSec: null,
        caption: null,
        revealChar: null,
        sortOrder: 1,
        createdAt: "2026-12-26T00:00:00Z",
      },
      {
        id: "m-receipt",
        giftId: "g-1",
        ownerId: "u-1",
        kind: "payment_receipt",
        storageKey: "receipts/r1.webp",
        mimeType: "image/webp",
        byteSize: 2000,
        durationSec: null,
        caption: null,
        revealChar: null,
        sortOrder: 0,
        createdAt: "2026-12-26T00:00:00Z",
      },
    ];

    const removed = findRemovedGiftMedia(attached, new Set(["m-1"]));
    expect(removed.map((m) => m.id)).toEqual(["m-2"]);
  });
});
