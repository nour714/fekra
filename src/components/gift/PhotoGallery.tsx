"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ImageOff } from "lucide-react";
import type { ResolvedPhoto } from "@/lib/db/types";
import { isLtrRevealSequence } from "@/lib/reveal-direction";
import type { TemplateThemeTokens } from "@/lib/templates";

interface PhotoGalleryProps {
  photos: ResolvedPhoto[];
  title: string;
  revealWord: string;
  theme: TemplateThemeTokens;
}

export function PhotoGallery({ photos, title, revealWord, theme }: PhotoGalleryProps) {
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});
  const [failed, setFailed] = useState<Record<string, boolean>>({});
  const reduced = useReducedMotion();

  if (photos.length === 0) return null;

  const toggleReveal = (index: number) => {
    setRevealed((prev) => ({ ...prev, [index]: !prev[index] }));
  };

  const letters = revealWord
    ? Array.from(revealWord.replace(/\s+/g, ""))
    : photos.map((p) => p.revealChar).filter(Boolean);

  const hasRevealLetters = letters.length > 0;
  const allRevealed = photos.every((p, i) => Boolean(revealed[i]) || !(p.revealChar || letters[i]));
  const joinedReveal = (
    revealWord.replace(/\s+/g, "") ||
    photos.map((p) => p.revealChar || "").join("")
  ).trim();
  const isLtrReveal = isLtrRevealSequence(joinedReveal);

  return (
    <section
      aria-label={title}
      className="rounded-3xl border p-5 shadow-lg sm:p-7"
      style={{
        backgroundColor: theme.surface,
        borderColor: theme.surfaceBorder,
        color: theme.text,
      }}
    >
      <div className="mb-5 text-center">
        <h2 className="font-display text-2xl font-bold sm:text-3xl">{title}</h2>
        {hasRevealLetters ? (
          <div className="mt-3 space-y-2">
            <p className="text-xs" style={{ color: theme.textMuted }}>
              اضغط على كل صورة لكشف الحرف المخفي
            </p>
            <div
              dir={isLtrReveal ? "ltr" : "rtl"}
              className="flex flex-wrap items-center justify-center gap-2"
              aria-live="polite"
            >
              {photos.map((p, idx) => {
                const ch = p.revealChar || letters[idx];
                if (!ch) return null;
                const isOpen = Boolean(revealed[idx]);
                return (
                  <motion.span
                    key={p.id}
                    animate={
                      isOpen && !reduced
                        ? { rotateY: [180, 0], scale: [0.85, 1.18, 1] }
                        : { rotateY: 0, scale: 1 }
                    }
                    transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
                    className="flex h-10 w-10 items-center justify-center rounded-xl border font-display text-xl font-bold shadow-xs"
                    style={{
                      backgroundColor: isOpen ? theme.accent : theme.bgSecondary,
                      color: isOpen ? theme.accentText : theme.textMuted,
                      borderColor: isOpen ? theme.accent : theme.surfaceBorder,
                    }}
                  >
                    {isOpen ? ch : "؟"}
                  </motion.span>
                );
              })}
            </div>
            {allRevealed && revealWord ? (
              <motion.p
                initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.78, y: 6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 280, damping: 18 }}
                dir={isLtrReveal ? "ltr" : "rtl"}
                className="font-script text-xl"
                style={{ color: theme.accent }}
              >
                {revealWord}
              </motion.p>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {photos.map((photo, idx) => {
          const ch = photo.revealChar || letters[idx];
          const isOpen = Boolean(revealed[idx]);
          const polaroidTilt = reduced ? 0 : idx % 2 === 0 ? -1.4 : 1.4;
          return (
            <motion.figure
              key={photo.id}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 26, scale: 0.94, rotate: polaroidTilt * 1.5 }}
              whileInView={{ opacity: 1, y: 0, scale: 1, rotate: polaroidTilt }}
              viewport={{ once: true, amount: 0.15 }}
              whileHover={reduced ? undefined : { rotate: 0, y: -6, scale: 1.02 }}
              whileTap={reduced ? undefined : { scale: 0.985 }}
              transition={{
                duration: 0.55,
                delay: reduced ? 0 : Math.min(idx * 0.08, 0.32),
                ease: [0.22, 1, 0.36, 1],
              }}
              className="group overflow-hidden rounded-2xl border p-2.5 shadow-md"
              style={{
                backgroundColor: theme.paperBg,
                color: theme.paperText,
                borderColor: theme.sealRim + "44",
              }}
            >
              <button
                type="button"
                onClick={() => toggleReveal(idx)}
                className="relative block aspect-[4/3] w-full overflow-hidden rounded-xl bg-black/5 text-start"
                aria-label={ch ? `صورة ${idx + 1} - اضغط لكشف الحرف` : `صورة ${idx + 1}`}
              >
                {failed[photo.id] ? (
                  <div
                    className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center"
                    style={{ backgroundColor: theme.bgSecondary, color: theme.textMuted }}
                  >
                    <ImageOff className="h-7 w-7 opacity-60" />
                    <span className="text-xs">تعذّر تحميل هذه الصورة</span>
                  </div>
                ) : (
                  <img
                    src={photo.url}
                    alt={photo.caption || `ذكرى ${idx + 1}`}
                    loading="lazy"
                    onError={() => setFailed((prev) => ({ ...prev, [photo.id]: true }))}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                )}

                {ch ? (
                  <motion.span
                    animate={
                      isOpen && !reduced
                        ? { rotateY: [180, 0], scale: [0.85, 1.22, 1] }
                        : { rotateY: 0, scale: 1 }
                    }
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute bottom-2.5 end-2.5 flex h-10 w-10 items-center justify-center rounded-full border-2 font-display text-lg font-bold shadow-lg"
                    style={{
                      backgroundColor: isOpen ? theme.sealColor : theme.bg + "dd",
                      color: "#FFF7EB",
                      borderColor: theme.sealRim,
                    }}
                  >
                    {isOpen ? ch : "؟"}
                  </motion.span>
                ) : null}
              </button>

              {photo.caption ? (
                <figcaption className="mt-2.5 px-1 text-center text-sm leading-relaxed opacity-85">
                  {photo.caption}
                </figcaption>
              ) : null}
            </motion.figure>
          );
        })}
      </div>
    </section>
  );
}
