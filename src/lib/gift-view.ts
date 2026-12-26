import { getAudioTrackById } from "./audio-library";
import { dbRepo } from "./db";
import type { GiftRecord, RecipientGiftView } from "./db/types";
import { safeExternalUrl } from "./security";

export async function buildRecipientGiftView(gift: GiftRecord): Promise<RecipientGiftView> {
  const mediaList = await dbRepo.listMediaByGiftId(gift.id);
  const mediaMap = new Map(mediaList.map((m) => [m.id, m]));

  const builtInTrack = getAudioTrackById(gift.songRef);
  const voiceMedia = gift.payload.voiceNoteMediaId ? mediaMap.get(gift.payload.voiceNoteMediaId) : undefined;
  const scratchMedia = gift.payload.scratchImageMediaId ? mediaMap.get(gift.payload.scratchImageMediaId) : undefined;

  const photos = (gift.payload.photos || [])
    .filter((p) => mediaMap.has(p.mediaId))
    .map((p) => ({
      id: p.mediaId,
      url: `/api/media/${p.mediaId}?gift=${encodeURIComponent(gift.publicToken)}`,
      caption: p.caption || "",
      revealChar: p.revealChar || "",
    }));

  // Fallback if media attached directly without payload order
  if (photos.length === 0) {
    mediaList
      .filter((m) => m.kind === "photo")
      .forEach((m) => {
        photos.push({
          id: m.id,
          url: `/api/media/${m.id}?gift=${encodeURIComponent(gift.publicToken)}`,
          caption: m.caption || "",
          revealChar: m.revealChar || "",
        });
      });
  }

  return {
    id: gift.id,
    publicToken: gift.publicToken,
    templateId: gift.templateId,
    senderGender: gift.senderGender,
    recipientGender: gift.recipientGender,
    senderName: gift.senderName,
    recipientName: gift.recipientName,
    songRef: gift.songRef,
    songUrl: builtInTrack?.src ?? null,
    songTitle: builtInTrack?.titleAr ?? null,
    voiceNoteUrl: voiceMedia
      ? `/api/media/${voiceMedia.id}?gift=${encodeURIComponent(gift.publicToken)}`
      : null,
    scratchImageUrl: scratchMedia
      ? `/api/media/${scratchMedia.id}?gift=${encodeURIComponent(gift.publicToken)}`
      : null,
    photos,
    payload: {
      ...gift.payload,
      externalSongUrl: safeExternalUrl(gift.payload.externalSongUrl),
    },
  };
}

export function isTimeCapsuleLocked(gift: GiftRecord, now: Date = new Date()): boolean {
  if (!gift.unlockAt) return false;
  const unlockTime = new Date(gift.unlockAt).getTime();
  if (Number.isNaN(unlockTime)) return false;
  return unlockTime > now.getTime();
}
