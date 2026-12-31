import { dbRepo } from "./db";
import { deleteMediaObjects } from "./storage";

export interface CleanupResult {
  deletedOrphans: number;
  deletedPendingGifts: number;
  deletedStorageFiles: number;
}

/**
 * Cleans up:
 * 1. Orphan media files (not attached to any gift, excluding payment receipts) older than `maxAgeHours`.
 * 2. Abandoned `pending_payment` gifts older than `maxAgeHours` that have NO submitted payment order,
 *    along with all their attached media files in storage.
 */
export async function runStorageCleanup(maxAgeHours = 6): Promise<CleanupResult> {
  const cutoffIso = new Date(Date.now() - maxAgeHours * 3600_000).toISOString();

  const orphans = await dbRepo.listOrphanMediaOlderThan(cutoffIso);
  const abandonedGiftIds = await dbRepo.listAbandonedPendingGiftIdsOlderThan(cutoffIso);

  const storageKeysToDelete: string[] = [];

  if (orphans.length > 0) {
    storageKeysToDelete.push(...orphans.map((o) => o.storageKey));
    await dbRepo.deleteMediaByIds(orphans.map((o) => o.id));
  }

  if (abandonedGiftIds.length > 0) {
    const giftMediaKeys = await dbRepo.deleteGiftsHardByIds(abandonedGiftIds);
    storageKeysToDelete.push(...giftMediaKeys);
  }

  const uniqueKeys = Array.from(new Set(storageKeysToDelete));
  if (uniqueKeys.length > 0) {
    await deleteMediaObjects(uniqueKeys);
  }

  return {
    deletedOrphans: orphans.length,
    deletedPendingGifts: abandonedGiftIds.length,
    deletedStorageFiles: uniqueKeys.length,
  };
}
