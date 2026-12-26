export interface CounterBreakdown {
  isFuture: boolean;
  years: number;
  months: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalSeconds: number;
}

/**
 * Calculates an accurate calendar-aware elapsed or countdown breakdown between targetIso and now.
 * Never returns negative values — switches cleanly to isFuture=true when targetIso > now.
 */
export function calculateCounter(targetIso: string, now: Date = new Date()): CounterBreakdown {
  const target = new Date(targetIso);
  if (Number.isNaN(target.getTime())) {
    return {
      isFuture: false,
      years: 0,
      months: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalSeconds: 0,
    };
  }

  const isFuture = target.getTime() > now.getTime();
  const start = isFuture ? new Date(now.getTime()) : new Date(target.getTime());
  const end = isFuture ? new Date(target.getTime()) : new Date(now.getTime());
  const totalSeconds = Math.max(0, Math.floor((end.getTime() - start.getTime()) / 1000));

  let years = end.getUTCFullYear() - start.getUTCFullYear();
  let months = end.getUTCMonth() - start.getUTCMonth();
  let days = end.getUTCDate() - start.getUTCDate();
  let hours = end.getUTCHours() - start.getUTCHours();
  let minutes = end.getUTCMinutes() - start.getUTCMinutes();
  let seconds = end.getUTCSeconds() - start.getUTCSeconds();

  if (seconds < 0) {
    seconds += 60;
    minutes -= 1;
  }
  if (minutes < 0) {
    minutes += 60;
    hours -= 1;
  }
  if (hours < 0) {
    hours += 24;
    days -= 1;
  }
  if (days < 0) {
    const prevMonthLastDay = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), 0)).getUTCDate();
    days += prevMonthLastDay;
    months -= 1;
  }
  if (months < 0) {
    months += 12;
    years -= 1;
  }

  return {
    isFuture,
    years: Math.max(0, years),
    months: Math.max(0, months),
    days: Math.max(0, days),
    hours: Math.max(0, hours),
    minutes: Math.max(0, minutes),
    seconds: Math.max(0, seconds),
    totalSeconds,
  };
}

export function formatArabicUnit(value: number, unit: "year" | "month" | "day" | "hour" | "minute" | "second"): string {
  const labels = {
    year: ["سنة", "سنتان", "سنوات"],
    month: ["شهر", "شهران", "أشهر"],
    day: ["يوم", "يومان", "أيام"],
    hour: ["ساعة", "ساعتان", "ساعات"],
    minute: ["دقيقة", "دقيقتان", "دقائق"],
    second: ["ثانية", "ثانيتان", "ثوانٍ"],
  }[unit];

  if (value === 1) return labels[0];
  if (value === 2) return labels[1];
  if (value >= 3 && value <= 10) return labels[2];
  return labels[0];
}
