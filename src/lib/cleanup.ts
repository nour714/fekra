import { dbRepo } from "./db";
import { getLiveSiteSettings } from "./site-settings-server";
import { deleteMediaObjects } from "./storage";

export interface CleanupResult {
  deletedOrphans: number;
  deletedPendingGifts: number;
  deletedStorageFiles: number;
  maxAgeHours: number;
}

/**
 * Cleans up:
 * 1. Orphan media files (not attached to any gift and not referenced by any order) older than `maxAgeHours`.
 * 2. Abandoned `pending_payment` gifts older than `maxAgeHours` that either have NO submitted payment order
 *    or whose orders are all `rejected` with the latest rejection older than `maxAgeHours`,
 *    along with all their attached media files (including receipt images) in storage.
 */
export async function runStorageCleanup(maxAgeHours?: number): Promise<CleanupResult> {
  const settings = maxAgeHours === undefined ? await getLiveSiteSettings() : null;
  const effectiveHours = Math.max(1, maxAgeHours ?? settings?.quotas.abandonedPendingCleanupHours ?? 6);
  const cutoffIso = new Date(Date.now() - effectiveHours * 3600_000).toISOString();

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
    maxAgeHours: effectiveHours,
  };
}
