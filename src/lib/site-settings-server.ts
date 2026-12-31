import { dbRepo } from "./db";
import { mergeSiteSettings, siteSettingsSchema, type SiteSettings } from "./site-settings";

const CACHE_TTL_MS = 15_000;

let cachedSettings: SiteSettings | null = null;
let cachedAt = 0;

export function invalidateSiteSettingsCache(): void {
  cachedSettings = null;
  cachedAt = 0;
}

export async function getLiveSiteSettings(options?: { bypassCache?: boolean }): Promise<SiteSettings> {
  const now = Date.now();
  if (!options?.bypassCache && cachedSettings && now - cachedAt < CACHE_TTL_MS) {
    return cachedSettings;
  }

  try {
    const raw = await dbRepo.getSiteSettingsRaw();
    const merged = mergeSiteSettings(raw);
    cachedSettings = merged;
    cachedAt = now;
    return merged;
  } catch {
    // Never break the live site if site_settings table is temporarily unreachable
    return cachedSettings ?? mergeSiteSettings(null);
  }
}

export async function saveLiveSiteSettings(
  next: SiteSettings,
  updatedBy: string
): Promise<SiteSettings> {
  const validated = siteSettingsSchema.parse(next);
  await dbRepo.saveSiteSettingsRaw(validated, updatedBy);
  cachedSettings = validated;
  cachedAt = Date.now();
  return validated;
}
