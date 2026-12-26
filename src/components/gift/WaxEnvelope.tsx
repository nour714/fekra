"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import type { TemplateThemeTokens } from "@/lib/templates";

interface WaxEnvelopeProps {
  theme: TemplateThemeTokens;
  senderName: string;
  recipientName: string;
  greetingLine: string;
  tapLabel: string;
  onOpen: () => void;
  compact?: boolean;
}

export function WaxEnvelope({
  theme,
  senderName,
  recipientName,
  greetingLine,
  tapLabel,
  onOpen,
  compact = false,
}: WaxEnvelopeProps) {
  const [opening, setOpening] = useState(false);

  const initials = `${senderName.trim().charAt(0) || "م"}${recipientName.trim().charAt(0) ? " · " + recipientName.trim().charAt(0) : ""}`;

  const handleTap = () => {
    if (opening) return;
    setOpening(true);
    // Fire immediately inside user gesture so audio playback unlocks on iOS Safari!
    onOpen();
  };

  return (
    <div className="flex w-full flex-col items-center justify-center text-center">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="mb-6 space-y-2"
      >
        <p
          className="font-script text-xl sm:text-2xl"
          style={{ color: theme.accent }}
        >
          {greetingLine}
        </p>
        <h1
          className={`font-display font-bold leading-tight ${compact ? "text-3xl" : "text-4xl sm:text-5xl"}`}
          style={{ color: theme.text }}
        >
          {recipientName}
        </h1>
      </motion.div>

      <button
        type="button"
        onClick={handleTap}
        aria-label={`${tapLabel} من ${senderName}`}
        className={`group relative block cursor-pointer select-none rounded-2xl border-0 bg-transparent p-0 transition-transform duration-300 hover:-translate-y-1 focus-visible:outline-2 ${
          compact
            ? "aspect-[1.48/1] w-full max-w-[300px]"
            : "aspect-[1.48/1] w-full max-w-[340px] sm:max-w-[400px]"
        }`}
        style={{ perspective: "1000px" }}
      >
        {/* Envelope back / interior */}
        <div
          className="absolute inset-0 z-0 rounded-2xl shadow-2xl"
          style={{
            backgroundColor: theme.envelopeBody,
            boxShadow: `0 24px 60px -15px rgba(0,0,0,0.45), inset 0 0 0 1px ${theme.sealRim}33`,
          }}
        />

        {/* Inner letter card tucked inside pocket, slides upward on open */}
        <motion.div
          animate={opening ? { y: -64, opacity: 1 } : { y: 4, opacity: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="paper-grain absolute inset-x-5 bottom-4 top-4 z-10 flex flex-col items-center justify-start rounded-xl border pt-5 shadow-lg"
          style={{
            backgroundColor: theme.paperBg,
            color: theme.paperText,
            borderColor: theme.sealRim + "55",
          }}
        >
          <span className="font-display text-lg font-bold">رسالة خاصة</span>
          <span className="mt-1 text-xs opacity-70">من {senderName}</span>
        </motion.div>

        {/* Envelope front pocket (left, right, and bottom folds — no side gaps) */}
        <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-2xl">
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(115deg, ${theme.envelopeBody} 0%, ${theme.envelopeFlap} 100%)`,
              clipPath: "polygon(0 0, 52% 52%, 0 100%)",
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(245deg, ${theme.envelopeBody} 0%, ${theme.envelopeFlap} 100%)`,
              clipPath: "polygon(100% 0, 48% 52%, 100% 100%)",
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(180deg, ${theme.envelopeFlap} 0%, ${theme.envelopeBody} 100%)`,
              clipPath: "polygon(0 100%, 50% 47%, 100% 100%)",
            }}
          />
          {/* Subtle fold seam highlights */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="absolute inset-0 h-full w-full"
          >
            <polyline
              points="0,100 50,47 100,100"
              fill="none"
              stroke={theme.sealRim}
              strokeOpacity="0.22"
              strokeWidth="0.6"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </div>

        {/* Subtle outer rim */}
        <div
          className="pointer-events-none absolute inset-0 z-20 rounded-2xl"
          style={{
            border: `1px solid ${theme.sealRim}40`,
          }}
        />

        {/* Top Flap (flips in 3D when opening) */}
        <motion.div
          animate={opening ? { rotateX: -165 } : { rotateX: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          style={{
            transformOrigin: "top center",
            backfaceVisibility: "hidden",
            filter: "drop-shadow(0 6px 10px rgba(0, 0, 0, 0.28))",
          }}
          className="pointer-events-none absolute inset-x-0 top-0 z-30 h-full overflow-hidden rounded-t-2xl"
        >
          <div
            className="h-full w-full"
            style={{
              background: `linear-gradient(180deg, ${theme.envelopeFlap} 0%, ${theme.envelopeBody} 100%)`,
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
              stroke={theme.sealRim}
              strokeOpacity="0.32"
              strokeWidth="0.7"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </motion.div>

        {/* Embossed Wax Seal */}
        <div className="pointer-events-none absolute left-1/2 top-[56%] z-40 -translate-x-1/2 -translate-y-1/2">
          <motion.div
            animate={opening ? { scale: 0, opacity: 0 } : { scale: 1, opacity: 1 }}
            transition={{ duration: 0.28 }}
          >
            <div
              className={`${opening ? "" : "animate-seal-pulse"} flex h-[74px] w-[74px] items-center justify-center rounded-full shadow-xl`}
              style={{
                background: `radial-gradient(circle at 30% 25%, ${theme.sealColor}, #290710 140%)`,
                border: `2.5px solid ${theme.sealRim}`,
                boxShadow: `0 10px 25px rgba(0,0,0,0.42), inset 0 2px 6px rgba(255,255,255,0.22)`,
              }}
            >
              <span
                className="font-script text-sm font-bold tracking-wide text-[#fff7eb]"
                dir="rtl"
              >
                {initials}
              </span>
            </div>
          </motion.div>
        </div>
      </button>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.25 }}
        className="mt-6 space-y-1.5"
      >
        <p className="text-sm font-semibold" style={{ color: theme.accent }}>
          {tapLabel}
        </p>
        <p className="text-xs" style={{ color: theme.textMuted }}>
          بكل ود من {senderName}
        </p>
      </motion.div>
    </div>
  );
}
