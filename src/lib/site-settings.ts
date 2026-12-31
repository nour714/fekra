import { z } from "zod";
import { APP_CONFIG } from "./config";
import { TEMPLATES, type TemplateCategory, type TemplateDefinition } from "./templates";

export interface TemplateOverride {
  isActive: boolean;
  nameAr: string;
  taglineAr: string;
  descriptionAr: string;
  sortOrder: number;
}

export interface SiteSettings {
  pricing: {
    templatePriceEgp: number;
    currencyAr: string;
    promoEnabled: boolean;
    freePromoGiftsPerUser: number;
    freePromoEndsAt: string;
    vodafoneCashNumber: string;
    instaPayAddress: string;
    supportWhatsapp: string;
  };
  content: {
    brandNameAr: string;
    brandNameEn: string;
    promoBannerVisible: boolean;
    promoBannerBadge: string;
    promoBannerCustomText: string;
    heroBadgeCustomText: string;
    heroTitleLine1: string;
    heroTitleLine2: string;
    heroSubtitle: string;
    heroPrimaryCta: string;
    heroSecondaryCta: string;
    footerTagline: string;
    announcementEnabled: boolean;
    announcementText: string;
    maintenanceEnabled: boolean;
    maintenanceMessage: string;
  };
  quotas: {
    maxActiveGiftsPerUser: number;
    maxPhotosPerGift: number;
    maxVoiceDurationSec: number;
    maxUploadsPerUserPerDay: number;
    abandonedPendingCleanupHours: number;
  };
  templates: {
    defaultTemplateId: string;
    overrides: Record<string, TemplateOverride>;
  };
}

export type EffectiveTemplate = TemplateDefinition & { isActive: boolean };

export function getDefaultSiteSettings(): SiteSettings {
  const overrides: Record<string, TemplateOverride> = {};
  for (const tpl of TEMPLATES) {
    overrides[tpl.id] = {
      isActive: true,
      nameAr: tpl.nameAr,
      taglineAr: tpl.taglineAr,
      descriptionAr: tpl.descriptionAr,
      sortOrder: tpl.sortOrder,
    };
  }

  return {
    pricing: {
      templatePriceEgp: APP_CONFIG.pricing.templatePriceEgp,
      currencyAr: APP_CONFIG.pricing.currencyAr,
      promoEnabled: true,
      freePromoGiftsPerUser: APP_CONFIG.pricing.freePromoGiftsPerUser,
      freePromoEndsAt: APP_CONFIG.pricing.freePromoEndsAt,
      vodafoneCashNumber: APP_CONFIG.pricing.vodafoneCashNumber,
      instaPayAddress: APP_CONFIG.pricing.instaPayAddress,
      supportWhatsapp: APP_CONFIG.pricing.supportWhatsapp,
    },
    content: {
      brandNameAr: APP_CONFIG.brandNameAr,
      brandNameEn: APP_CONFIG.brandNameEn,
      promoBannerVisible: true,
      promoBannerBadge: "عرض الإطلاق المحدود:",
      promoBannerCustomText: "",
      heroBadgeCustomText: "",
      heroTitleLine1: "مش مجرّد رسالة…",
      heroTitleLine2: "هدية تفاعلية تُفتح كالظرف وتُحفظ للذكرى.",
      heroSubtitle:
        "اختار قالباً، خصّصه بصورك وصوتك وكلمة سر ومفاجأة خدش بمعاينة حية، وشارك رابطاً خاصاً أو QR Code على واتساب في دقيقتين — بدون أي انتظار أو شغل يدوي.",
      heroPrimaryCta: "اصنع هديتك مجاناً",
      heroSecondaryCta: "جرّب الديمو الحي",
      footerTagline: "هدايا رقمية تفاعلية تُصنع في دقيقتين وتُحفظ للذكرى.",
      announcementEnabled: false,
      announcementText: "",
      maintenanceEnabled: false,
      maintenanceMessage:
        "نُجري تحديثاً سريعاً لتحسين سرعة المنصة — الهدايا المُرسلة تعمل بشكل طبيعي، وسيعود إنشاء الهدايا الجديدة خلال دقائق.",
    },
    quotas: {
      maxActiveGiftsPerUser: APP_CONFIG.quotas.maxActiveGiftsPerUser,
      maxPhotosPerGift: APP_CONFIG.quotas.maxPhotosPerGift,
      maxVoiceDurationSec: APP_CONFIG.quotas.maxVoiceDurationSec,
      maxUploadsPerUserPerDay: APP_CONFIG.quotas.maxUploadsPerUserPerDay,
      abandonedPendingCleanupHours: 6,
    },
    templates: {
      defaultTemplateId: "new-year-spark",
      overrides,
    },
  };
}

const templateOverrideSchema = z.object({
  isActive: z.boolean(),
  nameAr: z.string().trim().min(1).max(80),
  taglineAr: z.string().trim().max(160),
  descriptionAr: z.string().trim().max(400),
  sortOrder: z.number().int().min(0).max(100),
});

export const siteSettingsSchema = z.object({
  pricing: z.object({
    templatePriceEgp: z.number().int().min(0).max(5000),
    currencyAr: z.string().trim().min(1).max(16),
    promoEnabled: z.boolean(),
    freePromoGiftsPerUser: z.number().int().min(0).max(10),
    freePromoEndsAt: z.string().trim().min(4).max(64),
    vodafoneCashNumber: z.string().trim().max(40),
    instaPayAddress: z.string().trim().max(100),
    supportWhatsapp: z.string().trim().max(40),
  }),
  content: z.object({
    brandNameAr: z.string().trim().min(1).max(40),
    brandNameEn: z.string().trim().min(1).max(40),
    promoBannerVisible: z.boolean(),
    promoBannerBadge: z.string().trim().max(80),
    promoBannerCustomText: z.string().trim().max(240),
    heroBadgeCustomText: z.string().trim().max(160),
    heroTitleLine1: z.string().trim().min(1).max(120),
    heroTitleLine2: z.string().trim().min(1).max(160),
    heroSubtitle: z.string().trim().min(1).max(400),
    heroPrimaryCta: z.string().trim().min(1).max(60),
    heroSecondaryCta: z.string().trim().min(1).max(60),
    footerTagline: z.string().trim().min(1).max(200),
    announcementEnabled: z.boolean(),
    announcementText: z.string().trim().max(260),
    maintenanceEnabled: z.boolean(),
    maintenanceMessage: z.string().trim().max(320),
  }),
  quotas: z.object({
    maxActiveGiftsPerUser: z.number().int().min(1).max(50),
    maxPhotosPerGift: z.number().int().min(1).max(20),
    maxVoiceDurationSec: z.number().int().min(15).max(180),
    maxUploadsPerUserPerDay: z.number().int().min(5).max(200),
    abandonedPendingCleanupHours: z.number().int().min(1).max(168),
  }),
  templates: z.object({
    defaultTemplateId: z.string().trim().min(1).max(60),
    overrides: z.record(z.string(), templateOverrideSchema),
  }),
});

export function mergeSiteSettings(raw: unknown): SiteSettings {
  const defaults = getDefaultSiteSettings();
  if (!raw || typeof raw !== "object") {
    return defaults;
  }
  const obj = raw as Partial<SiteSettings>;

  const mergedOverrides: Record<string, TemplateOverride> = { ...defaults.templates.overrides };
  if (obj.templates?.overrides && typeof obj.templates.overrides === "object") {
    for (const tpl of TEMPLATES) {
      const ov = obj.templates.overrides[tpl.id];
      if (ov && typeof ov === "object") {
        mergedOverrides[tpl.id] = {
          isActive: typeof ov.isActive === "boolean" ? ov.isActive : true,
          nameAr: typeof ov.nameAr === "string" && ov.nameAr.trim() ? ov.nameAr.trim() : tpl.nameAr,
          taglineAr: typeof ov.taglineAr === "string" ? ov.taglineAr.trim() : tpl.taglineAr,
          descriptionAr:
            typeof ov.descriptionAr === "string" && ov.descriptionAr.trim()
              ? ov.descriptionAr.trim()
              : tpl.descriptionAr,
          sortOrder:
            typeof ov.sortOrder === "number" && Number.isFinite(ov.sortOrder)
              ? Math.max(0, Math.round(ov.sortOrder))
              : tpl.sortOrder,
        };
      }
    }
  }

  const candidate: SiteSettings = {
    pricing: {
      ...defaults.pricing,
      ...(obj.pricing && typeof obj.pricing === "object" ? obj.pricing : {}),
    },
    content: {
      ...defaults.content,
      ...(obj.content && typeof obj.content === "object" ? obj.content : {}),
    },
    quotas: {
      ...defaults.quotas,
      ...(obj.quotas && typeof obj.quotas === "object" ? obj.quotas : {}),
    },
    templates: {
      defaultTemplateId:
        typeof obj.templates?.defaultTemplateId === "string" &&
        TEMPLATES.some((t) => t.id === obj.templates?.defaultTemplateId)
          ? obj.templates.defaultTemplateId
          : defaults.templates.defaultTemplateId,
      overrides: mergedOverrides,
    },
  };

  const validated = siteSettingsSchema.safeParse(candidate);
  return validated.success ? validated.data : defaults;
}

export function isEffectiveFreePromoActive(
  settings: SiteSettings,
  now: Date = new Date()
): boolean {
  if (!settings.pricing.promoEnabled) return false;
  if (settings.pricing.freePromoGiftsPerUser <= 0) return false;
  const end = new Date(settings.pricing.freePromoEndsAt);
  if (Number.isNaN(end.getTime())) return false;
  return end.getTime() > now.getTime();
}

export function isEffectiveGiftFreeForUser(
  settings: SiteSettings,
  existingUsedCount: number,
  now: Date = new Date()
): boolean {
  if (settings.pricing.templatePriceEgp <= 0) return true;
  if (!isEffectiveFreePromoActive(settings, now)) return false;
  return existingUsedCount < settings.pricing.freePromoGiftsPerUser;
}

export function getEffectiveTemplates(
  settings: SiteSettings,
  options: { includeHidden?: boolean; category?: TemplateCategory | "all" } = {}
): EffectiveTemplate[] {
  const { includeHidden = false, category = "all" } = options;
  const list: EffectiveTemplate[] = TEMPLATES.map((tpl) => {
    const ov = settings.templates.overrides[tpl.id];
    return {
      ...tpl,
      nameAr: ov?.nameAr || tpl.nameAr,
      taglineAr: ov?.taglineAr ?? tpl.taglineAr,
      descriptionAr: ov?.descriptionAr || tpl.descriptionAr,
      sortOrder: ov?.sortOrder ?? tpl.sortOrder,
      isActive: ov ? ov.isActive : true,
    };
  });

  return list
    .filter((t) => (includeHidden ? true : t.isActive))
    .filter((t) => (category === "all" ? true : t.category === category))
    .sort((a, b) => a.sortOrder - b.sortOrder);
}
