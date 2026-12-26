import crypto from "node:crypto";
import { APP_CONFIG, isProductionRuntime } from "./config";

const UNLOCK_COOKIE_PREFIX = "fekra_unlock_";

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

export function hashSecretWord(plain: string): string {
  const normalized = plain.trim().toLowerCase();
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(normalized, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifySecretWord(plain: string, storedHash: string | null | undefined): boolean {
  if (!storedHash || !plain) return false;
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hexHash] = parts;
  if (!salt || !hexHash) return false;
  const normalized = plain.trim().toLowerCase();
  const derived = crypto.scryptSync(normalized, salt, 64);
  const expected = Buffer.from(hexHash, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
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
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    const allowedHosts = [
      "open.spotify.com",
      "spotify.link",
      "youtu.be",
      "youtube.com",
      "www.youtube.com",
      "music.youtube.com",
      "play.anghami.com",
      "anghami.com",
      "soundcloud.com",
      "music.apple.com",
    ];
    if (!allowedHosts.includes(url.hostname.toLowerCase())) return null;
    return url.toString();
  } catch {
    return null;
  }
}
