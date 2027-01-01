import { dbRepo } from "./db";
import { getLiveSiteSettings } from "./site-settings-server";
import { deleteMediaObjects } from "./storage";

export interface CleanupResult {
  deletedOrphans: number;
  deletedPendingGifts: number;
  deletedRejectedPrepaidOrders: number;
  deletedStorageFiles: number;
  maxAgeHours: number;
}

/**
 * Cleans up:
 * 1. Orphan media files (not attached to any gift and not referenced by any order) older than `maxAgeHours`.
 * 2. Abandoned `pending_payment` gifts older than `maxAgeHours` that either have NO submitted payment order
 *    or whose orders are all `rejected` with the latest rejection older than `maxAgeHours`,
 *    along with all their attached media files (including receipt images) in storage.
 * 3. Rejected prepaid orders (`gift_id IS NULL`) older than `maxAgeHours` along with their receipt images.
 */
export async function runStorageCleanup(
  maxAgeHours?: number,
  options?: { orphanMinAgeMinutes?: number }
): Promise<CleanupResult> {
  const settings = maxAgeHours === undefined ? await getLiveSiteSettings() : null;
  const effectiveHours = Math.max(
    0,
    maxAgeHours ?? settings?.quotas.abandonedPendingCleanupHours ?? 6
  );
  const nowMs = Date.now();
  const giftCutoffIso =
    effectiveHours === 0
      ? new Date(nowMs + 1000).toISOString()
      : new Date(nowMs - effectiveHours * 3600_000).toISOString();
  const orphanCutoffIso =
    effectiveHours === 0
      ? new Date(nowMs - Math.max(0, options?.orphanMinAgeMinutes ?? 0) * 60_000).toISOString()
      : giftCutoffIso;

  const [orphans, abandonedGiftIds, abandonedRejectedPrepaidOrderIds] = await Promise.all([
    dbRepo.listOrphanMediaOlderThan(orphanCutoffIso),
    dbRepo.listAbandonedPendingGiftIdsOlderThan(giftCutoffIso),
    dbRepo.listAbandonedRejectedPrepaidOrderIdsOlderThan(giftCutoffIso),
  ]);

  const storageKeysToDelete: string[] = [];

  if (orphans.length > 0) {
    storageKeysToDelete.push(...orphans.map((o) => o.storageKey));
    await dbRepo.deleteMediaByIds(orphans.map((o) => o.id));
  }

  if (abandonedGiftIds.length > 0) {
    const giftMediaKeys = await dbRepo.deleteGiftsHardByIds(abandonedGiftIds);
    storageKeysToDelete.push(...giftMediaKeys);
  }

  if (abandonedRejectedPrepaidOrderIds.length > 0) {
    const prepaidReceiptKeys = await dbRepo.deleteOrdersHardByIds(abandonedRejectedPrepaidOrderIds);
    storageKeysToDelete.push(...prepaidReceiptKeys);
  }

  const uniqueKeys = Array.from(new Set(storageKeysToDelete));
  if (uniqueKeys.length > 0) {
    await deleteMediaObjects(uniqueKeys);
  }

  return {
    deletedOrphans: orphans.length,
    deletedPendingGifts: abandonedGiftIds.length,
    deletedRejectedPrepaidOrders: abandonedRejectedPrepaidOrderIds.length,
    deletedStorageFiles: uniqueKeys.length,
    maxAgeHours: effectiveHours,
  };
}
