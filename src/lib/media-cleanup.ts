import type { GiftMediaRecord } from "./db/types";
import type { GiftPayload } from "./validation";

export function removeMediaIdFromPayload(
  payload: GiftPayload,
  mediaId: string
): { payload: GiftPayload; changed: boolean } {
  const nextPhotos = payload.photos.filter((p) => p.mediaId !== mediaId);
  const nextVoice = payload.voiceNoteMediaId === mediaId ? null : payload.voiceNoteMediaId;
  const nextScratch = payload.scratchImageMediaId === mediaId ? null : payload.scratchImageMediaId;

  const changed =
    nextPhotos.length !== payload.photos.length ||
    nextVoice !== payload.voiceNoteMediaId ||
    nextScratch !== payload.scratchImageMediaId;

  if (!changed) {
    return { payload, changed: false };
  }

  return {
    changed: true,
    payload: {
      ...payload,
      photos: nextPhotos,
      voiceNoteMediaId: nextVoice,
      scratchImageMediaId: nextScratch,
    },
  };
}

export function findRemovedGiftMedia(
  attachedMedia: GiftMediaRecord[],
  retainedMediaIds: Set<string>
): GiftMediaRecord[] {
  return attachedMedia.filter(
    (m) => m.kind !== "payment_receipt" && !retainedMediaIds.has(m.id)
  );
}
