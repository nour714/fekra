"use client";

import { useEffect, useMemo, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight, Clock, X } from "lucide-react";

const ARABIC_MONTHS = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];

// Week starts Saturday (Egyptian/Arabic calendar convention)
const ARABIC_WEEKDAYS = ["سبت", "أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة"];

interface ArabicDatePickerProps {
  label?: string;
  value: string; // "YYYY-MM-DD" or "YYYY-MM-DDTHH:mm"
  onChange: (value: string) => void;
  mode?: "date" | "datetime";
  placeholder?: string;
  allowClear?: boolean;
  quickPresets?: "future" | "past" | "none";
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function parseValue(val: string, mode: "date" | "datetime") {
  if (!val) return null;
  const [datePart, timePart] = val.split("T");
  const [yStr, mStr, dStr] = (datePart || "").split("-");
  const year = Number(yStr);
  const month = Number(mStr) - 1;
  const day = Number(dStr);
  if (!year || Number.isNaN(month) || !day) return null;

  let hour24 = 20;
  let minute = 0;
  if (mode === "datetime" && timePart) {
    const [hStr, minStr] = timePart.split(":");
    const h = Number(hStr);
    const mn = Number(minStr);
    if (!Number.isNaN(h)) hour24 = Math.min(23, Math.max(0, h));
    if (!Number.isNaN(mn)) minute = Math.min(59, Math.max(0, mn));
  }
  return { year, month, day, hour24, minute };
}

function formatTriggerDisplay(val: string, mode: "date" | "datetime"): string {
  const parsed = parseValue(val, mode);
  if (!parsed) return "";
  const dateLabel = `${parsed.day} ${ARABIC_MONTHS[parsed.month]} ${parsed.year}`;
  if (mode === "date") return dateLabel;
  const isPm = parsed.hour24 >= 12;
  const hour12 = parsed.hour24 % 12 || 12;
  return `${dateLabel} — ${pad2(hour12)}:${pad2(parsed.minute)} ${isPm ? "م" : "ص"}`;
}

function toValueString(year: number, month: number, day: number, hour24: number, minute: number, mode: "date" | "datetime"): string {
  const d = `${year}-${pad2(month + 1)}-${pad2(day)}`;
  if (mode === "date") return d;
  return `${d}T${pad2(hour24)}:${pad2(minute)}`;
}

export function ArabicDatePicker({
  label,
  value,
  onChange,
  mode = "date",
  placeholder,
  allowClear = true,
  quickPresets = "none",
}: ArabicDatePickerProps) {
  const [open, setOpen] = useState(false);
  const [yearPickerOpen, setYearPickerOpen] = useState(false);

  const today = useMemo(() => new Date(), []);
  const parsed = useMemo(() => parseValue(value, mode), [value, mode]);

  const [viewYear, setViewYear] = useState(() => parsed?.year ?? today.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => parsed?.month ?? today.getMonth());
  const [selYear, setSelYear] = useState(() => parsed?.year ?? today.getFullYear());
  const [selMonth, setSelMonth] = useState(() => parsed?.month ?? today.getMonth());
  const [selDay, setSelDay] = useState(() => parsed?.day ?? today.getDate());
  const [hour24, setHour24] = useState(() => parsed?.hour24 ?? 20);
  const [minute, setMinute] = useState(() => parsed?.minute ?? 0);

  useEffect(() => {
    if (!open) return;
    const base = parseValue(value, mode);
    const now = new Date();
    const y = base?.year ?? now.getFullYear();
    const m = base?.month ?? now.getMonth();
    const d = base?.day ?? now.getDate();
    setViewYear(y);
    setViewMonth(m);
    setSelYear(y);
    setSelMonth(m);
    setSelDay(d);
    setHour24(base?.hour24 ?? now.getHours());
    setMinute(base?.minute ?? Math.floor(now.getMinutes() / 5) * 5);
    setYearPickerOpen(false);
  }, [open, value, mode]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const calendarDays = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1);
    // JS getDay(): 0=Sun..6=Sat -> map so Sat=0, Sun=1, ..., Fri=6
    const offset = (first.getDay() + 1) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ day: number | null }> = [];
    for (let i = 0; i < offset; i++) cells.push({ day: null });
    for (let d = 1; d <= daysInMonth; d++) cells.push({ day: d });
    return cells;
  }, [viewYear, viewMonth]);

  const yearsList = useMemo(() => {
    const current = new Date().getFullYear();
    const start = mode === "datetime" ? current - 1 : 1960;
    const end = current + 10;
    const arr: number[] = [];
    for (let y = end; y >= start; y--) arr.push(y);
    return arr;
  }, [mode]);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const isPm = hour24 >= 12;
  const hour12 = hour24 % 12 || 12;

  const setHour12 = (h12: number, pm: boolean) => {
    if (pm) {
      setHour24(h12 === 12 ? 12 : h12 + 12);
    } else {
      setHour24(h12 === 12 ? 0 : h12);
    }
  };

  const applyPreset = (targetDate: Date) => {
    const y = targetDate.getFullYear();
    const m = targetDate.getMonth();
    const d = targetDate.getDate();
    const h = targetDate.getHours();
    const mn = targetDate.getMinutes();
    setViewYear(y);
    setViewMonth(m);
    setSelYear(y);
    setSelMonth(m);
    setSelDay(d);
    setHour24(h);
    setMinute(mn);
    onChange(toValueString(y, m, d, h, mn, mode));
    setOpen(false);
  };

  const handleConfirm = () => {
    onChange(toValueString(selYear, selMonth, selDay, hour24, minute, mode));
    setOpen(false);
  };

  const displayStr = formatTriggerDisplay(value, mode);

  return (
    <div className="w-full">
      {label ? (
        <span className="mb-1.5 block text-sm font-semibold text-[var(--text-primary)]">
          {label}
        </span>
      ) : null}

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex min-h-[46px] flex-1 items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-white px-4 text-start text-sm transition-colors hover:border-[var(--accent-primary)]/60"
        >
          <span className={displayStr ? "font-medium text-[var(--text-primary)]" : "text-[var(--text-secondary)]"}>
            {displayStr || placeholder || (mode === "datetime" ? "اختر التاريخ والوقت…" : "اختر التاريخ…")}
          </span>
          {mode === "datetime" ? (
            <Clock className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
          ) : (
            <Calendar className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
          )}
        </button>

        {allowClear && value ? (
          <button
            type="button"
            onClick={() => onChange("")}
            aria-label="مسح التاريخ"
            className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-white text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-rose-700"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={label || "اختيار التاريخ"}
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-sm overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={prevMonth}
                  aria-label="الشهر السابق"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-white text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={nextMonth}
                  aria-label="الشهر التالي"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-white text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setYearPickerOpen((p) => !p)}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-white px-3.5 text-sm font-bold text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
              >
                <span>{ARABIC_MONTHS[viewMonth]}</span>
                <span className="tabular-nums text-[var(--accent-primary)]">{viewYear}</span>
              </button>

              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="إغلاق"
                className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Quick Presets */}
            {quickPresets === "future" ? (
              <div className="mb-3 flex flex-wrap gap-1.5">
                {[
                  {
                    label: "بعد ساعة",
                    getDate: () => new Date(Date.now() + 3600_000),
                  },
                  {
                    label: "بكرة 12 ص",
                    getDate: () => {
                      const d = new Date();
                      d.setDate(d.getDate() + 1);
                      d.setHours(0, 0, 0, 0);
                      return d;
                    },
                  },
                  {
                    label: "بعد أسبوع",
                    getDate: () => {
                      const d = new Date();
                      d.setDate(d.getDate() + 7);
                      d.setHours(20, 0, 0, 0);
                      return d;
                    },
                  },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyPreset(preset.getDate())}
                    className="rounded-full border border-[var(--accent-gold)]/45 bg-white px-3 py-1 text-xs font-semibold text-[var(--accent-gold-text)] hover:bg-[#FDF8EC]"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            ) : null}

            {/* Year Selector Grid OR Days Calendar */}
            {yearPickerOpen ? (
              <div className="grid max-h-56 grid-cols-4 gap-1.5 overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-white p-2.5">
                {yearsList.map((y) => (
                  <button
                    key={y}
                    type="button"
                    onClick={() => {
                      setViewYear(y);
                      setYearPickerOpen(false);
                    }}
                    className={`tabular-nums rounded-xl py-2 text-xs font-semibold transition-colors ${
                      y === viewYear
                        ? "bg-[var(--accent-primary)] text-white"
                        : "text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
                    }`}
                  >
                    {y}
                  </button>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-3">
                <div className="mb-2 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[var(--text-secondary)]">
                  {ARABIC_WEEKDAYS.map((wd) => (
                    <span key={wd}>{wd}</span>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {calendarDays.map((cell, idx) => {
                    if (!cell.day) {
                      return <span key={`e-${idx}`} className="h-9" />;
                    }
                    const isSelected =
                      cell.day === selDay && viewMonth === selMonth && viewYear === selYear;
                    const isToday =
                      cell.day === today.getDate() &&
                      viewMonth === today.getMonth() &&
                      viewYear === today.getFullYear();

                    return (
                      <button
                        key={cell.day}
                        type="button"
                        onClick={() => {
                          setSelYear(viewYear);
                          setSelMonth(viewMonth);
                          setSelDay(cell.day!);
                          if (mode === "date") {
                            onChange(toValueString(viewYear, viewMonth, cell.day!, 0, 0, "date"));
                            setOpen(false);
                          }
                        }}
                        className={`tabular-nums flex h-9 w-full items-center justify-center rounded-xl text-xs font-semibold transition-all ${
                          isSelected
                            ? "bg-[var(--accent-primary)] text-white shadow-sm"
                            : isToday
                              ? "border border-[var(--accent-gold)] text-[var(--accent-primary)] hover:bg-[var(--surface-muted)]"
                              : "text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
                        }`}
                      >
                        {cell.day}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Time Selector (for datetime mode) */}
            {mode === "datetime" ? (
              <div className="mt-3 rounded-2xl border border-[var(--border-subtle)] bg-white p-3">
                <p className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
                  وقت الفتح
                </p>
                <div className="flex items-center justify-between gap-2">
                  {/* Hour 12 */}
                  <div className="flex flex-1 items-center justify-between rounded-xl bg-[var(--surface-muted)] px-2 py-1.5">
                    <button
                      type="button"
                      aria-label="تقليل الساعة"
                      onClick={() => setHour12(hour12 === 1 ? 12 : hour12 - 1, isPm)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-sm font-bold text-[var(--text-primary)] shadow-2xs"
                    >
                      −
                    </button>
                    <span className="tabular-nums text-sm font-bold text-[var(--text-primary)]">
                      {pad2(hour12)}
                    </span>
                    <button
                      type="button"
                      aria-label="زيادة الساعة"
                      onClick={() => setHour12(hour12 === 12 ? 1 : hour12 + 1, isPm)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-sm font-bold text-[var(--text-primary)] shadow-2xs"
                    >
                      +
                    </button>
                  </div>

                  <span className="font-bold text-[var(--text-secondary)]">:</span>

                  {/* Minutes (step 5 or exact) */}
                  <div className="flex flex-1 items-center justify-between rounded-xl bg-[var(--surface-muted)] px-2 py-1.5">
                    <button
                      type="button"
                      aria-label="تقليل الدقائق"
                      onClick={() => setMinute((m) => (m - 5 + 60) % 60)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-sm font-bold text-[var(--text-primary)] shadow-2xs"
                    >
                      −
                    </button>
                    <span className="tabular-nums text-sm font-bold text-[var(--text-primary)]">
                      {pad2(minute)}
                    </span>
                    <button
                      type="button"
                      aria-label="زيادة الدقائق"
                      onClick={() => setMinute((m) => (m + 5) % 60)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-sm font-bold text-[var(--text-primary)] shadow-2xs"
                    >
                      +
                    </button>
                  </div>

                  {/* AM / PM Arabic */}
                  <div className="flex rounded-xl bg-[var(--surface-muted)] p-1">
                    <button
                      type="button"
                      onClick={() => setHour12(hour12, false)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors ${
                        !isPm
                          ? "bg-[var(--accent-primary)] text-white"
                          : "text-[var(--text-secondary)]"
                      }`}
                    >
                      ص
                    </button>
                    <button
                      type="button"
                      onClick={() => setHour12(hour12, true)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors ${
                        isPm
                          ? "bg-[var(--accent-primary)] text-white"
                          : "text-[var(--text-secondary)]"
                      }`}
                    >
                      م
                    </button>
                  </div>
                </div>
              </div>
            ) : null}

            {/* Footer actions */}
            <div className="mt-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {allowClear ? (
                  <button
                    type="button"
                    onClick={() => {
                      onChange("");
                      setOpen(false);
                    }}
                    className="min-h-[40px] rounded-xl px-3 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]"
                  >
                    مسح
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => applyPreset(new Date())}
                  className="min-h-[40px] rounded-xl px-3 text-xs font-semibold text-[var(--accent-primary)] hover:bg-[var(--surface-muted)]"
                >
                  اليوم
                </button>
              </div>

              <button
                type="button"
                onClick={handleConfirm}
                className="min-h-[42px] rounded-full bg-[var(--accent-primary)] px-6 text-xs font-bold text-white hover:bg-[var(--accent-primary-hover)]"
              >
                تأكيد
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
