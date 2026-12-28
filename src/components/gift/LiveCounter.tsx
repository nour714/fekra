"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { calculateCounter, formatArabicUnit } from "@/lib/counter";
import type { TemplateThemeTokens } from "@/lib/templates";

interface LiveCounterProps {
  dateIso: string;
  label: string;
  theme: TemplateThemeTokens;
  variant?: "default" | "newyear";
  onZeroReached?: () => void;
}

export function LiveCounter({
  dateIso,
  label,
  theme,
  variant = "default",
  onZeroReached,
}: LiveCounterProps) {
  const [now, setNow] = useState<Date | null>(null);
  const reduced = useReducedMotion();
  const wasFutureRef = useRef<boolean>(false);
  const onZeroRef = useRef(onZeroReached);
  onZeroRef.current = onZeroReached;

  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const data = now ? calculateCounter(dateIso, now) : calculateCounter(dateIso, new Date(dateIso));

  useEffect(() => {
    if (!now) return;
    if (data.isFuture) {
      wasFutureRef.current = true;
    } else if (wasFutureRef.current) {
      wasFutureRef.current = false;
      onZeroRef.current?.();
    }
  }, [data.isFuture, now]);

  const cells: Array<{ value: number; unit: "year" | "month" | "day" | "hour" | "minute" | "second" }> = [
    ...(data.years > 0 ? [{ value: data.years, unit: "year" as const }] : []),
    ...(data.years > 0 || data.months > 0 ? [{ value: data.months, unit: "month" as const }] : []),
    { value: data.days, unit: "day" },
    { value: data.hours, unit: "hour" },
    { value: data.minutes, unit: "minute" },
    { value: data.seconds, unit: "second" },
  ];

  const isFourCell = cells.length === 4;
  const isSixCell = cells.length >= 6;

  if (variant === "newyear") {
    return (
      <section
        aria-label="العداد المباشر"
        className="relative overflow-hidden rounded-3xl border p-5 text-center shadow-2xl backdrop-blur-md sm:p-7"
        style={{
          background:
            "linear-gradient(165deg, rgba(17, 32, 58, 0.88) 0%, rgba(9, 17, 34, 0.94) 100%)",
          borderColor: "rgba(240, 204, 118, 0.38)",
          color: theme.text,
          boxShadow:
            "0 22px 54px -16px rgba(0, 0, 0, 0.7), inset 0 1px 0 rgba(255, 244, 214, 0.14)",
        }}
      >
        {/* Subtle corner sparkle accents */}
        <span aria-hidden="true" className="pointer-events-none absolute start-4 top-3.5 text-[10px] opacity-55" style={{ color: theme.accent }}>
          ✦
        </span>
        <span aria-hidden="true" className="pointer-events-none absolute end-4 top-3.5 text-[10px] opacity-55" style={{ color: theme.accent }}>
          ✦
        </span>

        <p
          className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-[11px] font-semibold tracking-wide"
          style={{
            color: theme.accent,
            borderColor: "rgba(240, 204, 118, 0.32)",
            backgroundColor: "rgba(240, 204, 118, 0.08)",
          }}
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {data.isFuture ? "العدّ التنازلي لمنتصف الليل · 12:00" : "منذ بداية عامنا الجديد"}
          </span>
        </p>

        {label ? (
          <h2 className="mt-2.5 font-display text-2xl font-bold sm:text-3xl">{label}</h2>
        ) : null}

        <div
          className={
            isFourCell
              ? "mt-5 grid grid-cols-4 gap-2 sm:gap-3.5"
              : isSixCell
                ? "mt-5 grid grid-cols-3 gap-2.5 sm:grid-cols-6 sm:gap-3"
                : "mt-5 flex flex-wrap justify-center gap-2.5 sm:grid sm:grid-cols-5 sm:gap-3"
          }
        >
          {cells.map((cell, idx) => (
            <motion.div
              key={cell.unit}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.92 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.2 }}
              whileHover={reduced ? undefined : { y: -3, scale: 1.03 }}
              transition={{
                duration: 0.45,
                delay: reduced ? 0 : idx * 0.06,
                ease: [0.22, 1, 0.36, 1],
              }}
              className={`relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border px-2 py-4 shadow-lg ${
                !isFourCell && !isSixCell ? "w-[calc(33.333%-0.5rem)] sm:w-auto" : ""
              }`}
              style={{
                background:
                  "linear-gradient(180deg, rgba(24, 43, 76, 0.92) 0%, rgba(11, 22, 42, 0.96) 50%, rgba(15, 29, 54, 0.94) 100%)",
                borderColor: "rgba(240, 204, 118, 0.35)",
                boxShadow: "inset 0 1px 0 rgba(255, 245, 214, 0.16)",
              }}
            >
              {/* Subtle split-flap horizontal hairline */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-black/30"
              />
              <motion.span
                key={`${cell.unit}-${now ? cell.value : 0}`}
                initial={reduced ? false : { y: -5, opacity: 0.65 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
                className="ny-gold-text tabular-nums relative z-10 font-display text-3xl font-bold leading-none sm:text-4xl"
                style={{ filter: "drop-shadow(0 2px 10px rgba(240, 204, 118, 0.25))" }}
              >
                {String(now ? cell.value : 0).padStart(2, "0")}
              </motion.span>
              <span
                className="relative z-10 mt-2 text-[11px] font-semibold"
                style={{ color: theme.textMuted }}
              >
                {formatArabicUnit(now ? cell.value : 0, cell.unit)}
              </span>
            </motion.div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="العداد المباشر"
      className="rounded-3xl border p-5 text-center shadow-lg sm:p-7"
      style={{
        backgroundColor: theme.surface,
        borderColor: theme.surfaceBorder,
        color: theme.text,
      }}
    >
      <p className="text-xs font-semibold tracking-wide" style={{ color: theme.accent }}>
        {data.isFuture ? "عدّ تنازلي للحظة المنتظرة" : "الوقت اللي جمعنا"}
      </p>
      {label ? (
        <h2 className="mt-1.5 font-display text-xl font-bold sm:text-2xl">{label}</h2>
      ) : null}

      <div
        className={
          isFourCell
            ? "mt-5 grid grid-cols-4 gap-2 sm:gap-3"
            : isSixCell
              ? "mt-5 grid grid-cols-3 gap-2.5 sm:grid-cols-6 sm:gap-3"
              : "mt-5 flex flex-wrap justify-center gap-2.5 sm:grid sm:grid-cols-5 sm:gap-3"
        }
      >
        {cells.map((cell, idx) => (
          <motion.div
            key={cell.unit}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.92 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            whileHover={reduced ? undefined : { y: -3, scale: 1.03 }}
            transition={{
              duration: 0.45,
              delay: reduced ? 0 : idx * 0.06,
              ease: [0.22, 1, 0.36, 1],
            }}
            className={`flex flex-col items-center justify-center rounded-2xl border px-2 py-3.5 shadow-sm ${
              !isFourCell && !isSixCell ? "w-[calc(33.333%-0.5rem)] sm:w-auto" : ""
            }`}
            style={{
              backgroundColor: theme.bgSecondary,
              borderColor: theme.surfaceBorder,
            }}
          >
            <motion.span
              key={`${cell.unit}-${now ? cell.value : 0}`}
              initial={reduced ? false : { y: -4, opacity: 0.7 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="tabular-nums font-display text-2xl font-bold leading-none sm:text-3xl"
              style={{ color: theme.accent }}
            >
              {String(now ? cell.value : 0).padStart(2, "0")}
            </motion.span>
            <span className="mt-1.5 text-[11px] font-medium" style={{ color: theme.textMuted }}>
              {formatArabicUnit(now ? cell.value : 0, cell.unit)}
            </span>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
