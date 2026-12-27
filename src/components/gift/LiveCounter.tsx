"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { calculateCounter, formatArabicUnit } from "@/lib/counter";
import type { TemplateThemeTokens } from "@/lib/templates";

interface LiveCounterProps {
  dateIso: string;
  label: string;
  theme: TemplateThemeTokens;
}

export function LiveCounter({ dateIso, label, theme }: LiveCounterProps) {
  const [now, setNow] = useState<Date | null>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const data = now ? calculateCounter(dateIso, now) : calculateCounter(dateIso, new Date(dateIso));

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
