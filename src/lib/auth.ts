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

export async function getSession(): Promise<AuthSession | null> {
  const cookieStore = await cookies();

  if (hasSupabaseConfig()) {
    const allCookies = cookieStore.getAll();
    const hasAuthCookie = allCookies.some(
      (c) => c.name.startsWith("sb-") && c.name.includes("-auth-token")
    );
    if (!hasAuthCookie) {
      return null;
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

    // Prefer local asymmetric JWT verification via getClaims() (cached JWKS, zero Auth DB queries)
    try {
      const claimsRes = await supabase.auth.getClaims();
      const claims = claimsRes.data?.claims;
      if (!claimsRes.error && claims && typeof claims.sub === "string") {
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

    // Fallback to Auth server verification (e.g. legacy symmetric JWT or refresh needed)
    try {
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user || !data.user.email) return null;
      const role: "user" | "admin" = isAdminEmail(data.user.email) ? "admin" : "user";
      return {
        userId: data.user.id,
        email: data.user.email,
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
