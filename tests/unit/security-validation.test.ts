import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  createUnlockCookieValue,
  generatePublicToken,
  hashSecretWord,
  normalizeSecretWord,
  safeExternalUrl,
  verifySecretWord,
  verifyUnlockCookieValue,
} from "@/lib/security";
import { createGiftSchema, verifyMagicBytes } from "@/lib/validation";

function makeLegacyScryptHash(plain: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(plain.trim().toLowerCase(), salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

describe("security helpers", () => {
  it("generates unguessable 22-char base64url tokens", () => {
    const a = generatePublicToken();
    const b = generatePublicToken();
    expect(a.length).toBeGreaterThanOrEqual(22);
    expect(a).not.toBe(b);
    expect(/^[A-Za-z0-9_-]+$/.test(a)).toBe(true);
  });

  it("hashes and verifies secret words with Arabic and numeral normalization", () => {
    const hash = hashSecretWord("أول قهوة 2027");
    expect(hash.startsWith("scrypt2$")).toBe(true);
    expect(verifySecretWord("أول قهوة 2027", hash)).toBe(true);
    expect(verifySecretWord("  اول   قهوه  ٢٠٢٧  ", hash)).toBe(true);
    expect(verifySecretWord("أَوَّل قَهْوَة 2027\u200f", hash)).toBe(true);
    expect(verifySecretWord("كلمة غلط", hash)).toBe(false);

    expect(normalizeSecretWord("مُنى وَ أَحمد ١٢٣")).toBe("مني و احمد 123");
  });

  it("stays backwards-compatible with legacy scrypt$ hashes including digits and hamza-less stored words", () => {
    const legacyDigits = makeLegacyScryptHash("1234");
    expect(verifySecretWord("1234", legacyDigits)).toBe(true);
    expect(verifySecretWord("١٢٣٤", legacyDigits)).toBe(true);
    expect(verifySecretWord("1235", legacyDigits)).toBe(false);

    const legacyArabicDigits = makeLegacyScryptHash("٢٠٢٧");
    expect(verifySecretWord("2027", legacyArabicDigits)).toBe(true);
    expect(verifySecretWord("٢٠٢٧", legacyArabicDigits)).toBe(true);

    const legacyArabicWord = makeLegacyScryptHash("اول قهوه");
    expect(verifySecretWord("أول قهوة", legacyArabicWord)).toBe(true);
    expect(verifySecretWord("اول  قهوه", legacyArabicWord)).toBe(true);
    expect(verifySecretWord("كلمة تانية", legacyArabicWord)).toBe(false);
  });

  it("signs unlock cookie bound to secret hash version", () => {
    const hashV1 = hashSecretWord("secret-1");
    const hashV2 = hashSecretWord("secret-2");
    const token = createUnlockCookieValue("gift-123", hashV1);
    expect(verifyUnlockCookieValue(token, "gift-123", hashV1)).toBe(true);
    expect(verifyUnlockCookieValue(token, "other-gift", hashV1)).toBe(false);
    expect(verifyUnlockCookieValue(token, "gift-123", hashV2)).toBe(false);
  });

  it("allows only trusted music domains in externalSongUrl", () => {
    expect(safeExternalUrl("https://open.spotify.com/track/123")).toBeTruthy();
    expect(safeExternalUrl("javascript:alert(1)")).toBeNull();
    expect(safeExternalUrl("https://evil.example.com/song")).toBeNull();
  });
});

describe("validation schemas", () => {
  it("requires secretWord when customSlug is set", () => {
    const res = createGiftSchema.safeParse({
      templateId: "crimson-seal",
      senderName: "عمر",
      recipientName: "مريم",
      customSlug: "omar-mariam",
      secretWord: "",
      payload: { letterBody: "بحبك" },
    });
    expect(res.success).toBe(false);
  });

  it("rejects reserved custom slugs", () => {
    const res = createGiftSchema.safeParse({
      templateId: "crimson-seal",
      senderName: "عمر",
      recipientName: "مريم",
      customSlug: "admin",
      secretWord: "1234",
      payload: { letterBody: "بحبك" },
    });
    expect(res.success).toBe(false);
  });

  it("validates magic bytes strictly", () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const fakeSvg = new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'></svg>");
    const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
    const mp4 = new Uint8Array([0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70, 0x4d, 0x34, 0x41, 0x20]);

    expect(verifyMagicBytes(jpeg, "image/jpeg")).toBe(true);
    expect(verifyMagicBytes(fakeSvg, "image/jpeg")).toBe(false);
    expect(verifyMagicBytes(webp, "image/webp")).toBe(true);
    expect(verifyMagicBytes(mp4, "audio/mp4")).toBe(true);
  });
});
