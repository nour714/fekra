export const APP_CONFIG = {
  brandNameAr: process.env.NEXT_PUBLIC_BRAND_NAME_AR || "فكرة",
  brandNameEn: process.env.NEXT_PUBLIC_BRAND_NAME_EN || "Fekra",
  appUrl: (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, ""),
  defaultTimezone: "Africa/Cairo",
  betaMode: true,
  pricing: {
    templatePriceEgp: Number(process.env.NEXT_PUBLIC_TEMPLATE_PRICE_EGP || 50),
    currencyAr: "ج.م",
    // Default 14 days from 2026-12-26 (Cairo time) — configurable via env var
    freePromoEndsAt:
      process.env.NEXT_PUBLIC_FREE_PROMO_ENDS_AT || "2027-01-09T23:59:59+02:00",
    // Number of free gifts per account while promo is active (default: 1st gift free across all templates)
    freePromoGiftsPerUser: Number(process.env.NEXT_PUBLIC_FREE_PROMO_GIFTS_PER_USER ?? 1),
    vodafoneCashNumber: process.env.NEXT_PUBLIC_VFCASH_NUMBER || "01064101706",
    instaPayAddress: process.env.NEXT_PUBLIC_INSTAPAY_ADDRESS || "",
    supportWhatsapp: process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP || "",
  },
  quotas: {
    maxActiveGiftsPerUser: 5,
    maxPhotosPerGift: 10,
    maxPhotoBytes: 1_500_000, // 1.5MB server cap (client targets <= 250KB WebP)
    maxVoiceBytes: 4_000_000, // 4MB server cap (stays safely under Vercel 4.5MB limit; supports extracted WAV/MP3)
    maxVoiceDurationSec: 90,
    maxReasons: 100,
    maxRevealWordChars: 8,
    maxUploadsPerUserPerDay: 40,
    maxPasswordAttempts: 5,
    passwordLockWindowMinutes: 15,
    unlockSessionMaxAgeSec: 60 * 60 * 2, // 2 hours
    maxReportsPerIpPerHour: 10,
  },
  allowedImageMime: ["image/webp", "image/jpeg", "image/png"] as const,
  allowedAudioMime: [
    "audio/mp4",
    "audio/webm",
    "audio/mpeg",
    "audio/x-m4a",
    "audio/aac",
    "audio/wav",
    "audio/x-wav",
    "audio/wave",
    "audio/ogg",
  ] as const,
  reservedSlugs: [
    "admin",
    "api",
    "auth",
    "checkout",
    "create",
    "dashboard",
    "demo",
    "g",
    "gift",
    "gifts",
    "help",
    "login",
    "privacy",
    "pricing",
    "terms",
    "templates",
    "static",
    "assets",
    "audio",
  ],
} as const;

export function isProductionRuntime(): boolean {
  return process.env.NODE_ENV === "production" || process.env.VERCEL === "1";
}

export function hasDatabaseUrl(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.startsWith("postgres"));
}

export function hasSupabaseConfig(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("your-project")
  );
}

export function hasR2Config(): boolean {
  return Boolean(
    process.env.R2_ACCOUNT_ID &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.R2_BUCKET_NAME &&
      !process.env.R2_ACCOUNT_ID.includes("your-")
  );
}

export function getSupabaseStorageBucket(): string {
  return process.env.SUPABASE_STORAGE_BUCKET || "gift-media";
}

export function hasSupabaseStorageConfig(): boolean {
  return hasSupabaseConfig();
}

export function hasVercelBlobConfig(): boolean {
  if (process.env.DISABLE_VERCEL_BLOB_FALLBACK === "true") return false;
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

export function allowLocalDevStore(): boolean {
  return !isProductionRuntime() && process.env.ALLOW_LOCAL_DEV_STORE === "true";
}

export function allowLocalDevStorage(): boolean {
  return !isProductionRuntime() && process.env.ALLOW_LOCAL_DEV_STORAGE === "true";
}

export function allowLocalDevAuth(): boolean {
  return !isProductionRuntime() && process.env.ALLOW_LOCAL_DEV_AUTH === "true";
}

export function getAdminEmails(): string[] {
  return (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return getAdminEmails().includes(email.trim().toLowerCase());
}

export function isFreePromoActive(now: Date = new Date()): boolean {
  const end = new Date(APP_CONFIG.pricing.freePromoEndsAt);
  if (Number.isNaN(end.getTime())) return false;
  return end.getTime() > now.getTime();
}

export function isGiftFreeForUser(existingPublishedOrPendingCount: number, now: Date = new Date()): boolean {
  if (!isFreePromoActive(now)) return false;
  const maxFree = APP_CONFIG.pricing.freePromoGiftsPerUser;
  if (maxFree <= 0) return false;
  return existingPublishedOrPendingCount < maxFree;
}
