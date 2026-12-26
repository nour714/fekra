import { describe, expect, it } from "vitest";
import { isLtrRevealSequence } from "@/lib/reveal-direction";

describe("isLtrRevealSequence", () => {
  it("returns true for Arabic-Indic year digits like ٢٠٢٧", () => {
    expect(isLtrRevealSequence("٢٠٢٧")).toBe(true);
  });

  it("returns true for Western digits, dates, and Latin words", () => {
    expect(isLtrRevealSequence("2027")).toBe(true);
    expect(isLtrRevealSequence("14/02")).toBe(true);
    expect(isLtrRevealSequence("2027!")).toBe(true);
    expect(isLtrRevealSequence("LOVE")).toBe(true);
  });

  it("returns false for Arabic words and empty input", () => {
    expect(isLtrRevealSequence("بحبك")).toBe(false);
    expect(isLtrRevealSequence("سوا")).toBe(false);
    expect(isLtrRevealSequence("عام ٢٠٢٧")).toBe(false);
    expect(isLtrRevealSequence("")).toBe(false);
    expect(isLtrRevealSequence("   ")).toBe(false);
  });
});
