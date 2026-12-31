import { describe, expect, it } from "vitest";
import {
  getDefaultSiteSettings,
  getEffectiveTemplates,
  isEffectiveFreePromoActive,
  isEffectiveGiftFreeForUser,
  mergeSiteSettings,
  siteSettingsSchema,
} from "@/lib/site-settings";

describe("site settings dynamic config", () => {
  it("merges partial overrides safely and preserves defaults", () => {
    const merged = mergeSiteSettings({
      pricing: { templatePriceEgp: 75, promoEnabled: false },
      content: { heroTitleLine1: "عنوان مخصص" },
      quotas: { maxPhotosPerGift: 6, abandonedPendingCleanupHours: 12 },
    });

    expect(merged.pricing.templatePriceEgp).toBe(75);
    expect(merged.pricing.promoEnabled).toBe(false);
    expect(merged.content.heroTitleLine1).toBe("عنوان مخصص");
    expect(merged.quotas.maxPhotosPerGift).toBe(6);
    expect(merged.quotas.abandonedPendingCleanupHours).toBe(12);
    expect(merged.templates.overrides["new-year-spark"]?.isActive).toBe(true);
  });

  it("handles hiding, renaming, and reordering templates", () => {
    const settings = getDefaultSiteSettings();
    settings.templates.overrides["crimson-seal"] = {
      ...settings.templates.overrides["crimson-seal"],
      isActive: false,
    };
    settings.templates.overrides["lavender-night"] = {
      ...settings.templates.overrides["lavender-night"],
      nameAr: "ليلة القمر",
      sortOrder: 0,
    };
    settings.templates.overrides["new-year-spark"] = {
      ...settings.templates.overrides["new-year-spark"],
      sortOrder: 5,
    };

    const visible = getEffectiveTemplates(settings);
    expect(visible.some((t) => t.id === "crimson-seal")).toBe(false);
    expect(visible[0]?.id).toBe("lavender-night");
    expect(visible[0]?.nameAr).toBe("ليلة القمر");

    const all = getEffectiveTemplates(settings, { includeHidden: true });
    expect(all.some((t) => t.id === "crimson-seal" && !t.isActive)).toBe(true);
  });

  it("evaluates free promo eligibility and zero-price mode accurately", () => {
    const settings = getDefaultSiteSettings();
    settings.pricing.freePromoEndsAt = "2027-01-10T00:00:00.000Z";
    settings.pricing.freePromoGiftsPerUser = 2;

    const beforeEnd = new Date("2026-12-31T12:00:00.000Z");
    const afterEnd = new Date("2027-01-15T12:00:00.000Z");

    expect(isEffectiveFreePromoActive(settings, beforeEnd)).toBe(true);
    expect(isEffectiveGiftFreeForUser(settings, 0, beforeEnd)).toBe(true);
    expect(isEffectiveGiftFreeForUser(settings, 1, beforeEnd)).toBe(true);
    expect(isEffectiveGiftFreeForUser(settings, 2, beforeEnd)).toBe(false);
    expect(isEffectiveFreePromoActive(settings, afterEnd)).toBe(false);

    settings.pricing.templatePriceEgp = 0;
    expect(isEffectiveGiftFreeForUser(settings, 5, afterEnd)).toBe(true);
  });

  it("rejects out-of-bounds quotas via Zod validation", () => {
    const invalid = getDefaultSiteSettings();
    invalid.quotas.maxPhotosPerGift = 999;
    expect(siteSettingsSchema.safeParse(invalid).success).toBe(false);
  });
});
