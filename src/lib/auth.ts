import crypto from "node:crypto";
import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import {
  allowLocalDevAuth,
  hasSupabaseConfig,
  isAdminEmail,
  isProductionRuntime,
} from "./config";
import { dbRepo } from "./db";
import { timingSafeStringEqual } from "./security";

export interface AuthSession {
  userId: string;
  email: string;
  role: "user" | "admin";
  mode: "supabase" | "dev";
}

export const DEV_AUTH_COOKIE = "fekra_dev_session";

function getDevAuthSecret(): string {
  return process.env.GIFT_SESSION_SECRET || crypto.createHash("sha256").update(process.cwd() + ":devauth").digest("hex");
}

export function createDevSessionToken(email: string): string {
  const cleanEmail = email.trim().toLowerCase();
  // Deterministic UUID v4-like ID derived from email so reloads keep user's gifts
  const hash = crypto.createHash("sha256").update("fekra-dev-user:" + cleanEmail).digest("hex");
  const userId = `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
  const payload = Buffer.from(JSON.stringify({ userId, email: cleanEmail, exp: Date.now() + 7 * 86400_000 })).toString("base64url");
  const sig = crypto.createHmac("sha256", getDevAuthSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function parseDevSessionToken(token: string | undefined): AuthSession | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto.createHmac("sha256", getDevAuthSecret()).update(payload).digest("base64url");
  if (!timingSafeStringEqual(sig, expected)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf-8")) as {
      userId: string;
      email: string;
      exp: number;
    };
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return {
      userId: parsed.userId,
      email: parsed.email,
      role: isAdminEmail(parsed.email) ? "admin" : "user",
      mode: "dev",
    };
  } catch {
    return null;
  }
}

const AUTH_CLAIMS_TIMEOUT_MS = 5_000;
const AUTH_USER_TIMEOUT_MS = 6_000;
// Match ONLY exact Supabase auth token cookies (single or chunked .0, .1, ...).
// Crucially excludes `sb-<ref>-auth-token-code-verifier`!
const SUPABASE_AUTH_TOKEN_COOKIE_RE = /^sb-[a-z0-9_-]+-auth-token(?:\.\d+)?$/i;

export function hasSupabaseAuthTokenCookie(
  cookiesList: Array<{ name: string; value: string }>
): boolean {
  return cookiesList.some((c) => SUPABASE_AUTH_TOKEN_COOKIE_RE.test(c.name) && Boolean(c.value));
}

export function extractSupabaseAccessToken(
  cookiesList: Array<{ name: string; value: string }>
): string | null {
  const authCookies = cookiesList.filter(
    (c) => SUPABASE_AUTH_TOKEN_COOKIE_RE.test(c.name) && Boolean(c.value)
  );
  if (authCookies.length === 0) return null;

  const baseCookie = authCookies.find((c) => !/\.\d+$/.test(c.name));
  let rawValue = baseCookie?.value ?? "";
  if (!rawValue) {
    const chunks = authCookies
      .map((c) => {
        const m = /\.(\d+)$/.exec(c.name);
        return m ? { idx: Number(m[1]), value: c.value } : null;
      })
      .filter((x): x is { idx: number; value: string } => x !== null)
      .sort((a, b) => a.idx - b.idx);
    rawValue = chunks.map((c) => c.value).join("");
  }
  if (!rawValue) return null;

  try {
    let jsonStr = rawValue;
    if (jsonStr.startsWith("base64-")) {
      jsonStr = Buffer.from(jsonStr.slice("base64-".length), "base64url").toString("utf-8");
    } else if (jsonStr.startsWith("%7B") || jsonStr.startsWith("%5B")) {
      jsonStr = decodeURIComponent(jsonStr);
    }
    const parsed = JSON.parse(jsonStr) as { access_token?: string };
    return typeof parsed.access_token === "string" && parsed.access_token.includes(".")
      ? parsed.access_token
      : null;
  } catch {
    return null;
  }
}

/**
 * Verifies a Supabase HS256 JWT locally using SUPABASE_JWT_SECRET (0.05ms, zero network).
 * Returns null if the secret isn't configured, algorithm isn't HS256, signature fails, or token is expired.
 */
function verifySupabaseJwtLocally(accessToken: string): AuthSession | null {
  const jwtSecret = process.env.SUPABASE_JWT_SECRET?.trim();
  if (!jwtSecret) return null;

  const parts = accessToken.split(".");
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;
  if (!headerB64 || !payloadB64 || !sigB64) return null;

  try {
    const header = JSON.parse(Buffer.from(headerB64, "base64url").toString("utf-8")) as {
      alg?: string;
    };
    if (header.alg !== "HS256") return null;

    const expectedSig = crypto
      .createHmac("sha256", jwtSecret)
      .update(`${headerB64}.${payloadB64}`)
      .digest("base64url");
    if (!timingSafeStringEqual(sigB64, expectedSig)) return null;

    const payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf-8")) as {
      sub?: string;
      email?: string;
      exp?: number;
      role?: string;
    };
    const nowSec = Math.floor(Date.now() / 1000);
    if (
      !payload.sub ||
      !payload.email ||
      typeof payload.exp !== "number" ||
      payload.exp <= nowSec
    ) {
      return null;
    }

    const role: "user" | "admin" = isAdminEmail(payload.email) ? "admin" : "user";
    return {
      userId: payload.sub,
      email: payload.email,
      role,
      mode: "supabase",
    };
  } catch {
    return null;
  }
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function getSession(): Promise<AuthSession | null> {
  const cookieStore = await cookies();

  if (hasSupabaseConfig()) {
    const allCookies = cookieStore.getAll();
    if (!hasSupabaseAuthTokenCookie(allCookies)) {
      return null;
    }

    // Fast path 1: Local HS256 verification via SUPABASE_JWT_SECRET (0ms, zero Auth server hits)
    const accessToken = extractSupabaseAccessToken(allCookies);
    if (accessToken) {
      const localSession = verifySupabaseJwtLocally(accessToken);
      if (localSession) {
        return localSession;
      }
    }

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return allCookies;
          },
          setAll(cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }>) {
            try {
              cookiesToSet.forEach(({ name, value, options }) =>
                cookieStore.set(name, value, options)
              );
            } catch {
              // Ignored when called from a Server Component
            }
          },
        },
      }
    );

    // Fast path 2: Local asymmetric JWT verification via getClaims() with strict timeout
    try {
      const claimsRes = await withTimeout(supabase.auth.getClaims(), AUTH_CLAIMS_TIMEOUT_MS);
      const claims = claimsRes?.data?.claims;
      if (claimsRes && !claimsRes.error && claims && typeof claims.sub === "string") {
        const email = typeof claims.email === "string" ? claims.email : "";
        if (email) {
          const role: "user" | "admin" = isAdminEmail(email) ? "admin" : "user";
          return {
            userId: claims.sub,
            email,
            role,
            mode: "supabase",
          };
        }
      }
    } catch {
      // Fall through to getUser() below
    }

    // Fallback: Auth server verification with strict 4s timeout so routes NEVER hang 300s
    try {
      const userRes = await withTimeout(supabase.auth.getUser(), AUTH_USER_TIMEOUT_MS);
      if (!userRes || userRes.error || !userRes.data.user || !userRes.data.user.email) {
        return null;
      }
      const role: "user" | "admin" = isAdminEmail(userRes.data.user.email) ? "admin" : "user";
      return {
        userId: userRes.data.user.id,
        email: userRes.data.user.email,
        role,
        mode: "supabase",
      };
    } catch {
      return null;
    }
  }

  if (allowLocalDevAuth() && !isProductionRuntime()) {
    const devToken = cookieStore.get(DEV_AUTH_COOKIE)?.value;
    const parsed = parseDevSessionToken(devToken);
    if (parsed) {
      await dbRepo.ensureProfile(parsed.userId, parsed.email, parsed.role);
    }
    return parsed;
  }

  return null;
}

export async function requireSession(): Promise<AuthSession> {
  const session = await getSession();
  if (!session) {
    throw new Error("UNAUTHORIZED");
  }
  return session;
}
