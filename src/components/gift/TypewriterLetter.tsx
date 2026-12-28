"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import type { TemplateThemeTokens } from "@/lib/templates";

interface TypewriterLetterProps {
  title: string;
  body: string;
  senderName: string;
  readAllLabel: string;
  theme: TemplateThemeTokens;
  variant?: "default" | "newyear";
}

export function TypewriterLetter({
  title,
  body,
  senderName,
  readAllLabel,
  theme,
  variant = "default",
}: TypewriterLetterProps) {
  const [displayedCount, setDisplayedCount] = useState(0);
  const [skipped, setSkipped] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || skipped) {
      setDisplayedCount(body.length);
      return;
    }

    setDisplayedCount(0);
    const id = window.setInterval(() => {
      setDisplayedCount((prev) => {
        if (prev >= body.length) {
          window.clearInterval(id);
          return prev;
        }
        return prev + 1;
      });
    }, 28);

    return () => window.clearInterval(id);
  }, [body, skipped]);

  const done = displayedCount >= body.length;

  if (variant === "newyear") {
    return (
      <article
        className="cotton-paper-grain relative mt-14 rounded-[1.75rem] border px-6 pb-8 pt-24 shadow-2xl sm:mt-16 sm:px-10 sm:pb-10 sm:pt-28"
        style={{
          backgroundColor: theme.paperBg,
          color: theme.paperText,
          borderColor: "#D7B05E",
          boxShadow:
            "0 26px 64px -18px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(243, 211, 126, 0.45)",
        }}
      >
        {/* Velvet Crimson Satin Bow perched at top center */}
        <img
          src="/templates/new-year-bow.webp"
          alt=""
          aria-hidden="true"
          width={140}
          height={170}
          className="pointer-events-none absolute -top-14 left-1/2 z-20 w-24 -translate-x-1/2 select-none drop-shadow-[0_12px_16px_rgba(18,5,8,0.42)] sm:-top-16 sm:w-28"
        />

        {/* Double Hairline Gilded Invitation Border */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2.5 rounded-[1.35rem] border"
          style={{ borderColor: "rgba(196, 152, 66, 0.55)" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-4 rounded-[1.1rem] border border-dashed"
          style={{ borderColor: "rgba(159, 25, 48, 0.22)" }}
        />

        {/* Ornate Art-Deco Corner Stars */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute start-5 top-5 text-xs"
          style={{ color: "#C6983E" }}
        >
          ✦
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute end-5 top-5 text-xs"
          style={{ color: "#C6983E" }}
        >
          ✦
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-5 start-5 text-xs"
          style={{ color: "#C6983E" }}
        >
          ✦
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-5 end-5 text-xs"
          style={{ color: "#C6983E" }}
        >
          ✦
        </span>

        <div className="relative z-10">
          <div className="mb-3 flex items-center justify-center gap-2 text-[11px] font-bold tracking-[0.22em]">
            <span className="h-px w-8 bg-[#C89B43]/55" aria-hidden="true" />
            <span dir="ltr" style={{ color: "#9F1930" }}>
              2027
            </span>
            <span className="h-px w-8 bg-[#C89B43]/55" aria-hidden="true" />
          </div>

          <div
            className="mb-5 flex flex-col items-center gap-2.5 border-b pb-4 text-center"
            style={{ borderColor: "rgba(198, 152, 66, 0.35)" }}
          >
            <h2
              className="font-display text-2xl font-bold leading-snug sm:text-3xl"
              style={{ color: "#7E1428" }}
            >
              {title}
            </h2>
            {!done ? (
              <button
                type="button"
                onClick={() => setSkipped(true)}
                className="rounded-full border px-3.5 py-1 text-xs font-semibold transition-opacity hover:opacity-80"
                style={{
                  borderColor: "#C6983E",
                  color: "#7E1428",
                  backgroundColor: "rgba(243, 211, 126, 0.16)",
                }}
              >
                {readAllLabel}
              </button>
            ) : null}
          </div>

          <p className="min-h-[120px] whitespace-pre-line text-center font-display text-xl leading-[2.05] sm:text-2xl sm:leading-[2.15]">
            {body.slice(0, displayedCount)}
            {!done ? (
              <span
                className="ms-0.5 inline-block h-5 w-0.5 animate-pulse align-middle"
                style={{ backgroundColor: theme.sealColor }}
                aria-hidden="true"
              />
            ) : null}
          </p>

          <div className="mt-7 flex items-center justify-center gap-3">
            <motion.span
              initial={{ scaleX: 0 }}
              animate={{ scaleX: done ? 1 : 0.35 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="h-px w-10 origin-center"
              style={{ backgroundColor: "#C6983E" }}
              aria-hidden="true"
            />
            <motion.p
              initial={{ opacity: 0.5, y: 4 }}
              animate={{ opacity: done ? 1 : 0.65, y: done ? 0 : 2 }}
              transition={{ duration: 0.45 }}
              className="font-script text-2xl sm:text-3xl"
              style={{ color: "#8E162B" }}
            >
              {senderName}
            </motion.p>
            <motion.span
              initial={{ scaleX: 0 }}
              animate={{ scaleX: done ? 1 : 0.35 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="h-px w-10 origin-center"
              style={{ backgroundColor: "#C6983E" }}
              aria-hidden="true"
            />
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      className="paper-grain relative rounded-3xl border p-6 shadow-xl sm:p-9"
      style={{
        backgroundColor: theme.paperBg,
        color: theme.paperText,
        borderColor: theme.sealRim + "55",
      }}
    >
      <div className="mb-4 flex items-center justify-between gap-3 border-b pb-3" style={{ borderColor: theme.sealRim + "44" }}>
        <h2 className="font-display text-2xl font-bold sm:text-3xl">{title}</h2>
        {!done ? (
          <button
            type="button"
            onClick={() => setSkipped(true)}
            className="shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-opacity hover:opacity-80"
            style={{ borderColor: theme.sealRim, color: theme.paperText }}
          >
            {readAllLabel}
          </button>
        ) : null}
      </div>

      <p className="min-h-[120px] whitespace-pre-line font-display text-xl leading-[2] sm:text-2xl sm:leading-[2.1]">
        {body.slice(0, displayedCount)}
        {!done ? (
          <span
            className="ms-0.5 inline-block h-5 w-0.5 animate-pulse align-middle"
            style={{ backgroundColor: theme.sealColor }}
            aria-hidden="true"
          />
        ) : null}
      </p>

      <div className="mt-6 flex items-center justify-end gap-2">
        <motion.span
          initial={{ scaleX: 0 }}
          animate={{ scaleX: done ? 1 : 0.35 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="h-px w-8 origin-right"
          style={{ backgroundColor: theme.sealRim }}
          aria-hidden="true"
        />
        <motion.p
          initial={{ opacity: 0.5, y: 4 }}
          animate={{ opacity: done ? 1 : 0.65, y: done ? 0 : 2 }}
          transition={{ duration: 0.45 }}
          className="font-script text-2xl"
          style={{ color: theme.sealColor }}
        >
          {senderName}
        </motion.p>
      </div>
    </article>
  );
}
