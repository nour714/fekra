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
    <div className="flex flex-col items-center justify-center text-center">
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
        className={`group relative cursor-pointer select-none rounded-3xl border-0 bg-transparent p-0 transition-transform duration-300 hover:-translate-y-1 focus-visible:outline-2 ${
          compact ? "h-52 w-full max-w-[300px]" : "h-60 w-full max-w-[328px] sm:h-68 sm:max-w-[400px]"
        }`}
        style={{ perspective: "1000px" }}
      >
        {/* Inner letter card peeking out on open */}
        <motion.div
          animate={opening ? { y: -56, opacity: 1 } : { y: 0, opacity: 0.9 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="paper-grain absolute inset-x-4 bottom-4 top-6 z-10 flex flex-col items-center justify-center rounded-2xl border shadow-lg"
          style={{
            backgroundColor: theme.paperBg,
            color: theme.paperText,
            borderColor: theme.sealRim + "55",
          }}
        >
          <span className="font-display text-lg font-bold">رسالة خاصة</span>
          <span className="mt-1 text-xs opacity-70">من {senderName}</span>
        </motion.div>

        {/* Envelope back base */}
        <div
          className="absolute inset-0 z-0 rounded-2xl shadow-2xl"
          style={{
            backgroundColor: theme.envelopeBody,
            boxShadow: `0 24px 60px -15px rgba(0,0,0,0.45), inset 0 0 0 1px ${theme.sealRim}33`,
          }}
        />

        {/* Envelope front fold */}
        <div
          className="absolute inset-0 z-20 rounded-2xl"
          style={{
            background: `linear-gradient(155deg, ${theme.envelopeBody} 0%, ${theme.envelopeFlap} 100%)`,
            clipPath: "polygon(0 38%, 50% 62%, 100% 38%, 100% 100%, 0 100%)",
            borderRadius: "1rem",
          }}
        />

        {/* Decorative subtle diagonal seam */}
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
            background: `linear-gradient(180deg, ${theme.envelopeFlap} 0%, ${theme.envelopeBody} 100%)`,
            clipPath: "polygon(0 0, 100% 0, 50% 60%)",
            backfaceVisibility: "hidden",
          }}
          className="absolute inset-x-0 top-0 z-30 h-full rounded-t-2xl drop-shadow-md"
        />

        {/* Embossed Wax Seal */}
        <motion.div
          animate={opening ? { scale: 0, opacity: 0 } : { scale: 1, opacity: 1 }}
          transition={{ duration: 0.28 }}
          className="animate-seal-pulse absolute left-1/2 top-[53%] z-40 flex h-[76px] w-[76px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full shadow-xl"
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
        </motion.div>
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
