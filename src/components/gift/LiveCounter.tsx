"use client";

import { useEffect, useState } from "react";
import { calculateCounter, formatArabicUnit } from "@/lib/counter";
import type { TemplateThemeTokens } from "@/lib/templates";

interface LiveCounterProps {
  dateIso: string;
  label: string;
  theme: TemplateThemeTokens;
}

export function LiveCounter({ dateIso, label, theme }: LiveCounterProps) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const data = now ? calculateCounter(dateIso, now) : calculateCounter(dateIso, new Date(dateIso));

  const cells: Array<{ value: number; unit: "year" | "month" | "day" | "hour" | "minute" | "second" }> = [
    ...(data.years > 0 ? [{ value: data.years, unit: "year" as const }] : []),
    { value: data.months, unit: "month" },
    { value: data.days, unit: "day" },
    { value: data.hours, unit: "hour" },
    { value: data.minutes, unit: "minute" },
    { value: data.seconds, unit: "second" },
  ];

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
        className={`mt-5 grid gap-2.5 sm:gap-3 ${
          cells.length >= 6 ? "grid-cols-3 sm:grid-cols-6" : "grid-cols-3 sm:grid-cols-5"
        }`}
      >
        {cells.map((cell) => (
          <div
            key={cell.unit}
            className="flex flex-col items-center justify-center rounded-2xl border px-2 py-3.5"
            style={{
              backgroundColor: theme.bgSecondary,
              borderColor: theme.surfaceBorder,
            }}
          >
            <span
              className="tabular-nums font-display text-2xl font-bold leading-none sm:text-3xl"
              style={{ color: theme.accent }}
            >
              {String(now ? cell.value : 0).padStart(2, "0")}
            </span>
            <span className="mt-1.5 text-[11px] font-medium" style={{ color: theme.textMuted }}>
              {formatArabicUnit(now ? cell.value : 0, cell.unit)}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
