import { describe, expect, it } from "vitest";
import { getGenderedCopy } from "@/lib/copy-gender";

describe("getGenderedCopy", () => {
  it("uses feminine endings for female recipient", () => {
    const copy = getGenderedCopy("male", "female");
    expect(copy.toPronoun).toBe("لكِ");
    expect(copy.tapToOpen).toContain("اضغطي");
    expect(copy.envelopeGreeting("مريم")).toBe("إليكِ يا مريم");
  });

  it("uses masculine endings for male recipient", () => {
    const copy = getGenderedCopy("female", "male");
    expect(copy.toPronoun).toBe("لكَ");
    expect(copy.tapToOpen).toContain("اضغط");
    expect(copy.tapToOpen).not.toContain("اضغطي");
    expect(copy.envelopeGreeting("عمر")).toBe("إليكَ يا عمر");
  });

  it("uses plural forms for family/group recipient", () => {
    const copy = getGenderedCopy("neutral", "plural");
    expect(copy.toPronoun).toBe("لكم");
    expect(copy.tapToOpen).toContain("اضغطوا");
  });

  it("uses neutral wording without gender assumptions", () => {
    const copy = getGenderedCopy("neutral", "neutral");
    expect(copy.toPronoun).toBe("لك");
  });
});
