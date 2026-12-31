"use client";

import { useEffect, useState } from "react";
import { Clock, Sparkles } from "lucide-react";
import { calculateCounter } from "@/lib/counter";
import {
  getDefaultSiteSettings,
  isEffectiveFreePromoActive,
  type SiteSettings,
} from "@/lib/site-settings";

interface PromoBannerProps {
  compact?: boolean;
  settings?: SiteSettings;
}

export function PromoBanner({ compact = false, settings }: PromoBannerProps) {
  const [now, setNow] = useState<Date | null>(null);
  const cfg = settings ?? getDefaultSiteSettings();

  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  if (!cfg.content.promoBannerVisible) {
    return null;
  }

  if (now && !cfg.content.promoBannerCustomText && !isEffectiveFreePromoActive(cfg, now)) {
    return null;
  }

  const endIso = cfg.pricing.freePromoEndsAt;
  const remaining = now ? calculateCounter(endIso, now) : null;
  const totalDays = remaining ? remaining.years * 365 + remaining.months * 30 + remaining.days : 14;

  return (
    <div className="border-b border-[var(--accent-gold)]/35 bg-[#240B14] px-4 py-2.5 text-[#FDF6F0]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-center text-xs sm:text-sm">
        {cfg.content.promoBannerBadge ? (
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#F0CB84]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{cfg.content.promoBannerBadge}</span>
          </span>
        ) : null}
        {cfg.content.promoBannerCustomText ? (
          <span>{cfg.content.promoBannerCustomText}</span>
        ) : (
          <span>
            كل القوالب{" "}
            <strong className="text-white">
              مجانية لأول{" "}
              {cfg.pricing.freePromoGiftsPerUser === 1
                ? "هدية"
                : `${cfg.pricing.freePromoGiftsPerUser} هدايا`}
            </strong>{" "}
            بدل{" "}
            <span className="line-through opacity-75">
              {cfg.pricing.templatePriceEgp} {cfg.pricing.currencyAr}
            </span>
          </span>
        )}
        {!compact && isEffectiveFreePromoActive(cfg, now ?? new Date()) && remaining && remaining.isFuture ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-[#F0CB84]">
            <Clock className="h-3 w-3" aria-hidden="true" />
            <span>
              متبقي {totalDays} يوم · {remaining.hours} س · {remaining.minutes} د
            </span>
          </span>
        ) : null}
      </div>
    </div>
  );
}
