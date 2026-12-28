"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Sparkles } from "lucide-react";
import type { TemplateThemeTokens } from "@/lib/templates";

interface NewYearEnvelopeProps {
  theme: TemplateThemeTokens;
  senderName: string;
  recipientName: string;
  greetingLine: string;
  tapLabel: string;
  yearLabel?: string;
  onOpen: () => void;
  compact?: boolean;
}

export function NewYearEnvelope({
  theme,
  senderName,
  recipientName,
  greetingLine,
  tapLabel,
  yearLabel = "2027",
  onOpen,
  compact = false,
}: NewYearEnvelopeProps) {
  const [opening, setOpening] = useState(false);
  const reduced = useReducedMotion();

  const initials = `${senderName.trim().charAt(0) || "م"}${
    recipientName.trim().charAt(0) ? " · " + recipientName.trim().charAt(0) : ""
  }`;

  const handleTap = () => {
    if (opening) return;
    setOpening(true);
    // Unlock mobile Safari / Android Chrome audio directly inside the tap gesture
    onOpen();
  };

  return (
    <div className="relative flex w-full flex-col items-center justify-center text-center">
      {/* Editorial 2027 Midnight Gala Header */}
      <motion.div
        initial={reduced ? { opacity: 0 } : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className={`${compact ? "mb-5 space-y-1.5" : "mb-7 space-y-2 sm:mb-9"}`}
      >
        <div className="inline-flex items-center gap-2.5">
          <span
            className="h-px w-8 opacity-65 sm:w-12"
            style={{
              background: `linear-gradient(90deg, transparent, ${theme.accent})`,
            }}
            aria-hidden="true"
          />
          <span
            dir="ltr"
            className={`ny-gold-text tabular-nums font-display font-bold tracking-[0.22em] ${
              compact ? "text-3xl" : "text-4xl sm:text-6xl"
            }`}
            style={{
              filter: "drop-shadow(0 0 22px rgba(240, 204, 118, 0.32))",
            }}
          >
            {yearLabel}
          </span>
          <span
            className="h-px w-8 opacity-65 sm:w-12"
            style={{
              background: `linear-gradient(270deg, transparent, ${theme.accent})`,
            }}
            aria-hidden="true"
          />
        </div>

        <p
          className={`font-script ${compact ? "text-lg" : "text-xl sm:text-2xl"}`}
          style={{ color: theme.accent }}
        >
          {greetingLine}
        </p>

        <h1
          className={`font-display font-bold leading-tight ${
            compact ? "text-3xl" : "text-4xl sm:text-5xl"
          }`}
          style={{
            color: theme.text,
            textShadow: "0 4px 24px rgba(0, 0, 0, 0.45)",
          }}
        >
          {recipientName}
        </h1>
      </motion.div>

      {/* Spotlight Halo + Luxury Cotton Envelope */}
      <div className="relative flex w-full items-center justify-center">
        {/* Warm golden spotlight behind envelope */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[135%] w-[115%] max-w-[460px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-75 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(243, 211, 126, 0.28) 0%, rgba(159, 25, 48, 0.16) 48%, transparent 72%)",
          }}
        />

        <button
          type="button"
          onClick={handleTap}
          aria-label={`${tapLabel} من ${senderName}`}
          className={`group relative block cursor-pointer select-none rounded-2xl border-0 bg-transparent p-0 transition-transform duration-300 hover:-translate-y-1.5 focus-visible:outline-2 ${
            compact
              ? "aspect-[1.48/1] w-full max-w-[290px]"
              : "aspect-[1.48/1] w-full max-w-[340px] sm:max-w-[420px]"
          }`}
          style={{ perspective: "1100px" }}
        >
          {/* Envelope Back / Gold-Lined Interior */}
          <div
            className="absolute inset-0 z-0 rounded-2xl"
            style={{
              background:
                "linear-gradient(155deg, #253659 0%, #15233E 55%, #0F1A30 100%)",
              boxShadow:
                "0 30px 70px -15px rgba(0,0,0,0.68), 0 0 0 1px rgba(243, 211, 126, 0.35)",
            }}
          />

          {/* Metallic champagne inner foil liner glimpse */}
          <div
            className="pointer-events-none absolute inset-1.5 z-0 rounded-xl opacity-85"
            style={{
              background:
                "linear-gradient(135deg, #F5DA92 0%, #CFA047 38%, #FCE9B5 68%, #B98732 100%)",
            }}
          />

          {/* Inner Gala Invitation Card (slides up on open) */}
          <motion.div
            animate={
              opening
                ? { y: compact ? -62 : -84, opacity: 1, scale: 1 }
                : { y: 4, opacity: 0, scale: 0.96 }
            }
            transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
            className="cotton-paper-grain absolute inset-x-4 bottom-3 top-3 z-10 flex flex-col items-center justify-start rounded-xl border pt-4 shadow-xl"
            style={{
              backgroundColor: theme.paperBg,
              color: theme.paperText,
              borderColor: "#D9B45F",
            }}
          >
            <div
              className="pointer-events-none absolute inset-1.5 rounded-lg border"
              style={{ borderColor: "rgba(205, 162, 74, 0.45)" }}
            />
            <span
              dir="ltr"
              className="font-display text-xs font-bold tracking-[0.28em]"
              style={{ color: "#9F1930" }}
            >
              ✦ {yearLabel} ✦
            </span>
            <span className="mt-1 font-display text-lg font-bold">
              عام سعيد يا {recipientName}
            </span>
            <span className="mt-0.5 text-[11px] opacity-75">
              بكل ود من {senderName}
            </span>
          </motion.div>

          {/* Cream Cotton Envelope Front Pocket */}
          <div className="cotton-paper-grain pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-2xl">
            {/* Left Fold */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(118deg, #FAF3E5 0%, #EFE2CC 65%, #E3D1B3 100%)",
                clipPath: "polygon(0 0, 52% 52%, 0 100%)",
              }}
            />
            {/* Right Fold */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(242deg, #FAF3E5 0%, #EFE2CC 65%, #E3D1B3 100%)",
                clipPath: "polygon(100% 0, 48% 52%, 100% 100%)",
              }}
            />
            {/* Bottom Fold */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, #F4E8D4 0%, #FBF5E9 48%, #EFE2CC 100%)",
                clipPath: "polygon(0 100%, 50% 47%, 100% 100%)",
              }}
            />
            {/* Gold Foil Seam & Inner Hairline Border */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="absolute inset-0 h-full w-full"
            >
              <polyline
                points="0,100 50,47 100,100"
                fill="none"
                stroke="#C69A44"
                strokeOpacity="0.42"
                strokeWidth="0.7"
                vectorEffect="non-scaling-stroke"
              />
              <rect
                x="2.2"
                y="3.2"
                width="95.6"
                height="93.6"
                rx="3"
                fill="none"
                stroke="#CFA44F"
                strokeOpacity="0.32"
                strokeWidth="0.6"
                vectorEffect="non-scaling-stroke"
              />
            </svg>

            {/* Horizontal Deep Ruby Satin Ribbon Band with wrapped-edge depth */}
            <motion.div
              animate={opening ? { opacity: 0, scaleX: 1.08 } : { opacity: 1, scaleX: 1 }}
              transition={{ duration: 0.35 }}
              className="absolute inset-x-0 top-[56%] h-6 -translate-y-1/2 sm:h-7"
              style={{
                background:
                  "linear-gradient(90deg, rgba(36, 4, 10, 0.52) 0%, transparent 7%, transparent 93%, rgba(36, 4, 10, 0.52) 100%), linear-gradient(180deg, #6A0D1E 0%, #A31A33 34%, #C22A45 50%, #8C142B 72%, #590918 100%)",
                boxShadow:
                  "0 4px 10px rgba(24, 6, 12, 0.34), inset 0 1px 0 rgba(255, 224, 178, 0.38), inset 0 -1px 0 rgba(0, 0, 0, 0.35)",
              }}
            />
          </div>

          {/* Outer Gold-Tinted Paper Edge */}
          <div
            className="pointer-events-none absolute inset-0 z-20 rounded-2xl"
            style={{
              boxShadow:
                "inset 0 0 0 1px rgba(212, 172, 92, 0.55), inset 0 2px 12px rgba(255, 255, 255, 0.55)",
            }}
          />

          {/* Top Flap (3D flip on open) */}
          <motion.div
            animate={opening ? { rotateX: -168 } : { rotateX: 0 }}
            transition={{ duration: 0.68, ease: [0.22, 1, 0.36, 1] }}
            style={{
              transformOrigin: "top center",
              backfaceVisibility: "hidden",
              filter: "drop-shadow(0 8px 14px rgba(15, 10, 8, 0.28))",
            }}
            className="pointer-events-none absolute inset-x-0 top-0 z-30 h-full overflow-hidden rounded-t-2xl"
          >
            <div
              className="cotton-paper-grain h-full w-full"
              style={{
                background:
                  "linear-gradient(180deg, #FDF9F0 0%, #F5EBD7 72%, #E8D9BE 100%)",
                clipPath: "polygon(0 0, 100% 0, 50% 58%)",
              }}
            />
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="absolute inset-0 h-full w-full"
            >
              <polyline
                points="0,0 50,58 100,0"
                fill="none"
                stroke="#C69A44"
                strokeOpacity="0.62"
                strokeWidth="0.9"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </motion.div>

          {/* Dual-Tone Embossed Organic Wax Seal (Ruby × Champagne Gold) */}
          <div className="pointer-events-none absolute left-1/2 top-[56%] z-40 -translate-x-1/2 -translate-y-1/2">
            <motion.div
              animate={opening ? { scale: 0, opacity: 0, rotate: -18 } : { scale: 1, opacity: 1, rotate: 0 }}
              transition={{ duration: 0.3 }}
            >
              <div
                className={`${opening ? "" : "animate-seal-pulse"} relative flex h-[78px] w-[78px] items-center justify-center sm:h-[86px] sm:w-[86px]`}
              >
                {/* Organic scalloped wax seal silhouette */}
                <svg
                  viewBox="0 0 100 100"
                  aria-hidden="true"
                  className="absolute inset-0 h-full w-full drop-shadow-[0_12px_20px_rgba(12,6,10,0.52)]"
                >
                  <defs>
                    <linearGradient id="nyWaxDual" x1="15%" y1="15%" x2="88%" y2="88%">
                      <stop offset="0%" stopColor="#B8213B" />
                      <stop offset="46%" stopColor="#891328" />
                      <stop offset="68%" stopColor="#C89B49" />
                      <stop offset="100%" stopColor="#E9C775" />
                    </linearGradient>
                    <radialGradient id="nyWaxHighlight" cx="32%" cy="26%" r="58%">
                      <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
                      <stop offset="100%" stopColor="#000000" stopOpacity="0.22" />
                    </radialGradient>
                  </defs>
                  {/* Organic poured wax outer rim */}
                  <path
                    d="M50 3 C59 2,67 7,75 11 C83 15,91 22,94 31 C97 40,95 49,95 58 C95 67,91 77,84 84 C77 91,68 95,58 96 C48 97,38 96,29 92 C20 88,12 81,8 72 C4 63,5 53,5 43 C5 33,9 23,16 16 C23 9,33 5,42 4 Z"
                    fill="url(#nyWaxDual)"
                  />
                  <path
                    d="M50 3 C59 2,67 7,75 11 C83 15,91 22,94 31 C97 40,95 49,95 58 C95 67,91 77,84 84 C77 91,68 95,58 96 C48 97,38 96,29 92 C20 88,12 81,8 72 C4 63,5 53,5 43 C5 33,9 23,16 16 C23 9,33 5,42 4 Z"
                    fill="url(#nyWaxHighlight)"
                  />
                  {/* Recessed inner stamp ring */}
                  <circle
                    cx="50"
                    cy="50"
                    r="35"
                    fill="none"
                    stroke="#FCE4A6"
                    strokeOpacity="0.72"
                    strokeWidth="1.6"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="31"
                    fill="none"
                    stroke="#3B0812"
                    strokeOpacity="0.38"
                    strokeWidth="1.2"
                  />
                </svg>

                <div className="relative z-10 flex flex-col items-center justify-center text-[#FFF8E8]">
                  <span
                    className="font-script text-sm font-bold leading-none sm:text-base"
                    style={{ textShadow: "0 1px 4px rgba(25, 4, 8, 0.7)" }}
                    dir="rtl"
                  >
                    {initials}
                  </span>
                  <span
                    dir="ltr"
                    className="mt-1 text-[8px] font-bold tracking-[0.22em] text-[#FCE6AD]"
                  >
                    {yearLabel}
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        </button>

        {/* Celebratory Midnight Burst Banner while opening */}
        {opening ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.75, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute -top-12 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full border px-5 py-1.5 shadow-2xl backdrop-blur-md"
            style={{
              backgroundColor: "rgba(11, 21, 40, 0.88)",
              borderColor: "rgba(243, 211, 126, 0.65)",
            }}
          >
            <span className="ny-gold-text inline-flex items-center gap-1.5 font-display text-base font-bold sm:text-lg">
              <Sparkles className="h-4 w-4 text-[#F3D37E]" aria-hidden="true" />
              عام سعيد {yearLabel}
            </span>
          </motion.div>
        ) : null}
      </div>

      {/* Bottom Invitation CTA */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: opening ? 0 : 1 }}
        transition={{ delay: opening ? 0 : 0.3, duration: 0.4 }}
        className="mt-7 space-y-1.5"
      >
        <p
          className="inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold sm:text-sm"
          style={{
            color: theme.accent,
            borderColor: "rgba(240, 204, 118, 0.35)",
            backgroundColor: "rgba(17, 32, 58, 0.55)",
          }}
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{tapLabel}</span>
        </p>
        <p className="text-xs" style={{ color: theme.textMuted }}>
          بكل ود من {senderName}
        </p>
      </motion.div>
    </div>
  );
}
