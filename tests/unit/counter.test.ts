import { describe, expect, it } from "vitest";
import { calculateCounter, formatArabicUnit } from "@/lib/counter";

describe("calculateCounter", () => {
  it("calculates elapsed time accurately for past date", () => {
    const now = new Date("2026-02-14T12:00:00.000Z");
    const result = calculateCounter("2024-02-14T10:30:00.000Z", now);
    expect(result.isFuture).toBe(false);
    expect(result.years).toBe(2);
    expect(result.months).toBe(0);
    expect(result.days).toBe(0);
    expect(result.hours).toBe(1);
    expect(result.minutes).toBe(30);
    expect(result.seconds).toBe(0);
  });

  it("switches cleanly to countdown for future date with no negative values", () => {
    const now = new Date("2026-12-26T10:00:00.000Z");
    const result = calculateCounter("2026-12-29T12:15:30.000Z", now);
    expect(result.isFuture).toBe(true);
    expect(result.days).toBe(3);
    expect(result.hours).toBe(2);
    expect(result.minutes).toBe(15);
    expect(result.seconds).toBe(30);
  });

  it("handles invalid date safely", () => {
    const result = calculateCounter("not-a-date", new Date());
    expect(result.totalSeconds).toBe(0);
    expect(result.years).toBe(0);
  });

  it("formats Arabic units correctly", () => {
    expect(formatArabicUnit(1, "day")).toBe("يوم");
    expect(formatArabicUnit(2, "day")).toBe("يومان");
    expect(formatArabicUnit(5, "day")).toBe("أيام");
    expect(formatArabicUnit(12, "day")).toBe("يوم");
  });
});
