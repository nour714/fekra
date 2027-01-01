"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Heart, Sparkles, X } from "lucide-react";
import { APP_CONFIG } from "@/lib/config";
import type { TemplateThemeTokens } from "@/lib/templates";
import { NewYearBackdrop } from "./NewYearBackdrop";
import { ParticleField } from "./ParticleField";

interface FinalMessageOverlayProps {
  open: boolean;
  onClose: () => void;
  title: string;
  message: string;
  reasons: string[];
  reasonsTitle: string;
  showViralCta: boolean;
  isFreePromoActive?: boolean;
  theme: TemplateThemeTokens;
  variant?: "default" | "newyear";
}

export function FinalMessageOverlay({
  open,
  onClose,
  title,
  message,
  reasons,
  reasonsTitle,
  showViralCta,
  isFreePromoActive = false,
  theme,
  variant = "default",
}: FinalMessageOverlayProps) {
  const [showCtaCard, setShowCtaCard] = useState(false);
  const isNewYear = variant === "newyear";

  useEffect(() => {
    if (!open) {
      setShowCtaCard(false);
      return;
    }
    const timer = window.setTimeout(() => setShowCtaCard(true), 2000);
    return () => window.clearTimeout(timer);
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto px-4 py-8 sm:py-12"
      style={{ background: theme.gradientBackdrop, color: theme.text }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="final-msg-heading"
    >
      {isNewYear ? (
        <NewYearBackdrop intense burstSignal={1} />
      ) : (
        <ParticleField style={theme.particleStyle} color={theme.accent} intense />
      )}

      <div className="relative z-10 mx-auto max-w-xl">
        <div className="mb-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            aria-label="العودة إلى الهدية"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-sm"
            style={{ borderColor: theme.surfaceBorder, backgroundColor: theme.surface + "cc", color: theme.text }}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className={`${isNewYear ? "cotton-paper-grain relative mt-12 pt-24 sm:mt-14 sm:pt-28" : "paper-grain"} rounded-3xl border p-7 text-center shadow-2xl sm:p-10`}
          style={{
            backgroundColor: theme.paperBg,
            color: theme.paperText,
            borderColor: isNewYear ? "#D7B05E" : theme.sealRim + "77",
          }}
        >
          {isNewYear ? (
            <>
              <img
                src="/templates/new-year-bow.webp"
                alt=""
                aria-hidden="true"
                width={130}
                height={158}
                className="pointer-events-none absolute -top-14 left-1/2 z-20 w-24 -translate-x-1/2 select-none drop-shadow-[0_10px_14px_rgba(18,5,8,0.4)] sm:-top-16 sm:w-28"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-2.5 rounded-2xl border"
                style={{ borderColor: "rgba(196, 152, 66, 0.5)" }}
              />
            </>
          ) : (
            <motion.div
              animate={{ scale: [1, 1.08, 1] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
              className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full shadow-lg"
              style={{ backgroundColor: theme.sealColor, color: "#FFF7EB" }}
              aria-hidden="true"
            >
              {theme.particleStyle === "fireworks" ? (
                <Sparkles className="h-7 w-7" />
              ) : (
                <Heart className="h-7 w-7 fill-current" />
              )}
            </motion.div>
          )}
          <h2
            id="final-msg-heading"
            className="font-display text-3xl font-bold sm:text-4xl"
            style={isNewYear ? { color: "#7E1428" } : undefined}
          >
            {title}
          </h2>
          <p className="mt-4 whitespace-pre-line font-display text-xl leading-[2] sm:text-2xl">
            {message}
          </p>
        </motion.div>

        {reasons.length > 0 ? (
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            aria-label={reasonsTitle}
            className="mt-6 rounded-3xl border p-6 shadow-xl"
            style={{
              backgroundColor: theme.surface + "ee",
              borderColor: theme.surfaceBorder,
            }}
          >
            <h3 className="mb-4 text-center font-display text-2xl font-bold" style={{ color: theme.accent }}>
              {reasonsTitle}
            </h3>
            <ol className="space-y-2.5">
              {reasons.map((reason, idx) => (
                <motion.li
                  key={`${idx}-${reason.slice(0, 10)}`}
                  initial={{ opacity: 0, x: 18 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  whileHover={{ x: -3 }}
                  transition={{
                    duration: 0.4,
                    delay: Math.min(idx * 0.045, 0.36),
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm leading-relaxed sm:text-base"
                  style={{
                    backgroundColor: theme.bgSecondary,
                    borderColor: theme.surfaceBorder,
                  }}
                >
                  <span
                    className="tabular-nums mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                    style={{ backgroundColor: theme.accent, color: theme.accentText }}
                  >
                    {idx + 1}
                  </span>
                  <span>{reason}</span>
                </motion.li>
              ))}
            </ol>
          </motion.section>
        ) : null}

        {showViralCta && showCtaCard ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-6 rounded-3xl border p-5 text-center backdrop-blur-md"
            style={{
              backgroundColor: theme.surface + "dd",
              borderColor: theme.accent + "66",
            }}
          >
            <p className="font-display text-xl font-bold">جاء دورك تصنع لحظة زي دي!</p>
            <p className="mt-1 text-xs sm:text-sm" style={{ color: theme.textMuted }}>
              {isFreePromoActive
                ? `اصنع هديتك التفاعلية على ${APP_CONFIG.brandNameAr} مجاناً خلال دقيقتين`
                : `اصنع هديتك التفاعلية على ${APP_CONFIG.brandNameAr} خلال دقيقتين`}
            </p>
            <Link
              href="/create?utm_source=gift_final_card&utm_medium=referral"
              className="mt-4 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-6 text-sm font-bold shadow-md transition-opacity hover:opacity-90"
              style={{ backgroundColor: theme.accent, color: theme.accentText }}
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{isFreePromoActive ? "اصنع هديتك مجاناً" : "اصنع هديتك الآن"}</span>
            </Link>
          </motion.div>
        ) : null}
      </div>
    </div>
  );
}
