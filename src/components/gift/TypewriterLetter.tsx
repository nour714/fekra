"use client";

import { useEffect, useState } from "react";
import type { TemplateThemeTokens } from "@/lib/templates";

interface TypewriterLetterProps {
  title: string;
  body: string;
  senderName: string;
  readAllLabel: string;
  theme: TemplateThemeTokens;
}

export function TypewriterLetter({
  title,
  body,
  senderName,
  readAllLabel,
  theme,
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
        <span className="h-px w-8" style={{ backgroundColor: theme.sealRim }} aria-hidden="true" />
        <p className="font-script text-2xl" style={{ color: theme.sealColor }}>
          {senderName}
        </p>
      </div>
    </article>
  );
}
