import crypto from "node:crypto";
import { APP_CONFIG, isProductionRuntime } from "./config";
import { normalizeExternalSongUrl } from "./external-media";

const UNLOCK_COOKIE_PREFIX = "fekra_unlock_";
const VIEWED_COOKIE_PREFIX = "fekra_viewed_";

let devFallbackSessionSecret: string | null = null;
let devFallbackIpSecret: string | null = null;

function getSessionSecret(): string {
  const fromEnv = process.env.GIFT_SESSION_SECRET;
  if (fromEnv && fromEnv.length >= 16 && !fromEnv.startsWith("replace-with-")) {
    return fromEnv;
  }
  if (isProductionRuntime()) {
    throw new Error("GIFT_SESSION_SECRET must be set in production.");
  }
  if (!devFallbackSessionSecret) {
    devFallbackSessionSecret = crypto.createHash("sha256").update(process.cwd() + ":session").digest("hex");
  }
  return devFallbackSessionSecret;
}

function getIpHashSecret(): string {
  const fromEnv = process.env.IP_HASH_SECRET;
  if (fromEnv && fromEnv.length >= 16 && !fromEnv.startsWith("replace-with-")) {
    return fromEnv;
  }
  if (isProductionRuntime()) {
    throw new Error("IP_HASH_SECRET must be set in production.");
  }
  if (!devFallbackIpSecret) {
    devFallbackIpSecret = crypto.createHash("sha256").update(process.cwd() + ":ip").digest("hex");
  }
  return devFallbackIpSecret;
}

export function generatePublicToken(): string {
  return crypto.randomBytes(16).toString("base64url");
}

export function generateUuid(): string {
  return crypto.randomUUID();
}

const ARABIC_INDIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const EXTENDED_ARABIC_INDIC_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

function stripInvisibleChars(input: string): string {
  return input.replace(/[\u200B-\u200F\u061C\uFEFF\u202A-\u202E\u2066-\u2069]/g, "");
}

function toAsciiDigits(input: string): string {
  return input
    .replace(/[٠-٩]/g, (d) => String(ARABIC_INDIC_DIGITS.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(EXTENDED_ARABIC_INDIC_DIGITS.indexOf(d)));
}

function toArabicIndicDigits(input: string): string {
  return input.replace(/[0-9]/g, (d) => ARABIC_INDIC_DIGITS[Number(d)] ?? d);
}

/**
 * Normalizes Arabic/English gift secret words so everyday mobile keyboard differences
 * (hamza variants, taa marbuta vs haa, alef maksura vs yaa, Arabic vs Western digits,
 * tashkeel, invisible BiDi characters, and repeated spaces) never cause false rejections.
 */
export function normalizeSecretWord(plain: string): string {
  const cleaned = toAsciiDigits(stripInvisibleChars(plain.normalize("NFKC")));
  return cleaned
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "") // strip Arabic tashkeel & tatweel
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function hashSecretWord(plain: string): string {
  const normalized = normalizeSecretWord(plain);
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(normalized, salt, 64).toString("hex");
  return `scrypt2$${salt}$${derived}`;
}

function verifyScryptCandidate(candidate: string, salt: string, expected: Buffer): boolean {
  const derived = crypto.scryptSync(candidate, salt, 64);
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function verifySecretWord(plain: string, storedHash: string | null | undefined): boolean {
  if (!storedHash || !plain) return false;
  const parts = storedHash.split("$");
  if (parts.length !== 3) return false;
  const [scheme, salt, hexHash] = parts;
  if (!salt || !hexHash) return false;
  const expected = Buffer.from(hexHash, "hex");
  if (expected.length !== 64) return false;

  if (scheme === "scrypt2") {
    return verifyScryptCandidate(normalizeSecretWord(plain), salt, expected);
  }

  if (scheme === "scrypt") {
    // Legacy hashes stored with `plain.trim().toLowerCase()`.
    // Try exact match first, then a small bounded set of digit/whitespace/Arabic variants
    // so existing gifts remain unlockable across mobile keyboards.
    const exact = plain.trim().toLowerCase();
    const candidates = new Set<string>([exact]);

    const cleanedSpaces = stripInvisibleChars(plain).replace(/\s+/g, " ").trim().toLowerCase();
    candidates.add(cleanedSpaces);

    const asciiDigits = toAsciiDigits(cleanedSpaces);
    candidates.add(asciiDigits);

    const arabicDigits = toArabicIndicDigits(cleanedSpaces);
    candidates.add(arabicDigits);

    const normalized = normalizeSecretWord(plain);
    candidates.add(normalized);

    for (const candidate of candidates) {
      if (candidate && verifyScryptCandidate(candidate, salt, expected)) {
        return true;
      }
    }
    return false;
  }

  return false;
}

export function hashClientIp(ip: string): string {
  return crypto.createHmac("sha256", getIpHashSecret()).update(ip || "unknown").digest("hex").slice(0, 32);
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip") || "unknown";
}

export function getUnlockCookieName(giftId: string): string {
  return `${UNLOCK_COOKIE_PREFIX}${giftId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
}

export function getViewedCookieName(giftId: string): string {
  return `${VIEWED_COOKIE_PREFIX}${giftId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
}

export function hashGiftViewer(
  giftId: string,
  opts: { userId?: string | null; ip: string; userAgent?: string | null }
): string {
  const ua = (opts.userAgent || "").trim().toLowerCase().slice(0, 140);
  const identity = opts.userId ? `user:${opts.userId}` : `ip:${opts.ip || "unknown"}|ua:${ua}`;
  return crypto
    .createHmac("sha256", getIpHashSecret())
    .update(`gift_view:${giftId}:${identity}`)
    .digest("hex")
    .slice(0, 32);
}

export function createUnlockCookieValue(giftId: string, secretHashVersion: string): string {
  const exp = Math.floor(Date.now() / 1000) + APP_CONFIG.quotas.unlockSessionMaxAgeSec;
  const versionTag = crypto.createHash("sha256").update(secretHashVersion).digest("hex").slice(0, 12);
  const payload = `${giftId}.${exp}.${versionTag}`;
  const sig = crypto.createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyUnlockCookieValue(
  cookieValue: string | undefined,
  giftId: string,
  secretHashVersion: string
): boolean {
  if (!cookieValue) return false;
  const parts = cookieValue.split(".");
  if (parts.length !== 4) return false;
  const [cGiftId, expStr, versionTag, sig] = parts;
  if (cGiftId !== giftId) return false;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;

  const expectedVersion = crypto.createHash("sha256").update(secretHashVersion).digest("hex").slice(0, 12);
  if (versionTag !== expectedVersion) return false;

  const payload = `${cGiftId}.${expStr}.${versionTag}`;
  const expectedSig = crypto.createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function verifyTurnstileToken(token: string | undefined | null, ip: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    // Turnstile is optional during free beta setup when secret key is unset
    return true;
  }
  if (!token) return false;

  try {
    const body = new URLSearchParams({
      secret,
      response: token,
      remoteip: ip,
    });
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean };
    return Boolean(data.success);
  } catch {
    return false;
  }
}

export function timingSafeStringEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

export function safeExternalUrl(raw: string | null | undefined): string | null {
  return normalizeExternalSongUrl(raw);
}

export interface UploadTicketPayload {
  userId: string;
  storageKey: string;
  kind: "photo" | "voice_note" | "scratch_image" | "payment_receipt";
  mimeType: string;
  durationSec: number | null;
  exp: number;
}

const UPLOAD_TICKET_TTL_SEC = 10 * 60; // 10 minutes

export function createUploadTicket(
  input: Omit<UploadTicketPayload, "exp">,
  ttlSec: number = UPLOAD_TICKET_TTL_SEC
): string {
  const payload: UploadTicketPayload = {
    ...input,
    exp: Math.floor(Date.now() / 1000) + ttlSec,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(`upload_ticket:${encoded}`)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyUploadTicket(
  token: string | undefined | null,
  expectedUserId: string
): UploadTicketPayload | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(`upload_ticket:${encoded}`)
    .digest("base64url");
  if (!timingSafeStringEqual(sig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf-8")
    ) as Partial<UploadTicketPayload>;
    if (
      !parsed ||
      parsed.userId !== expectedUserId ||
      typeof parsed.storageKey !== "string" ||
      !parsed.storageKey.startsWith(`uploads/${expectedUserId}/`) ||
      typeof parsed.mimeType !== "string" ||
      typeof parsed.exp !== "number" ||
      parsed.exp < Math.floor(Date.now() / 1000) ||
      !["photo", "voice_note", "scratch_image", "payment_receipt"].includes(String(parsed.kind))
    ) {
      return null;
    }
    return {
      userId: parsed.userId,
      storageKey: parsed.storageKey,
      kind: parsed.kind as UploadTicketPayload["kind"],
      mimeType: parsed.mimeType,
      durationSec: typeof parsed.durationSec === "number" ? parsed.durationSec : null,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}
