import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";

const REFRESH_BUFFER_SEC = 5 * 60; // Only refresh via Supabase Auth when < 5 min remain
const MIDDLEWARE_AUTH_TIMEOUT_MS = 3_500;
const SUPABASE_AUTH_TOKEN_COOKIE_RE = /^sb-[a-z0-9_-]+-auth-token(?:\.\d+)?$/i;

function decodeBase64UrlToString(b64url: string): string {
  const padded = b64url.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  return atob(padded + "=".repeat(padLen));
}

/**
 * Inspects the Supabase auth cookie's expiry locally (0ms, zero network) solely to decide
 * whether middleware needs to refresh the session. Authorization is ALWAYS verified
 * cryptographically downstream in `getSession()`.
 */
function readSupabaseTokenExpirySec(cookies: Array<{ name: string; value: string }>): number | null {
  const authCookies = cookies.filter(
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
      jsonStr = decodeBase64UrlToString(jsonStr.slice("base64-".length));
    } else if (jsonStr.startsWith("%7B") || jsonStr.startsWith("%5B")) {
      jsonStr = decodeURIComponent(jsonStr);
    }
    const parsed = JSON.parse(jsonStr) as {
      expires_at?: number;
      access_token?: string;
    };
    if (typeof parsed.expires_at === "number" && Number.isFinite(parsed.expires_at)) {
      return parsed.expires_at;
    }
    if (typeof parsed.access_token === "string") {
      const jwtParts = parsed.access_token.split(".");
      if (jwtParts.length === 3 && jwtParts[1]) {
        const payload = JSON.parse(decodeBase64UrlToString(jwtParts[1])) as { exp?: number };
        if (typeof payload.exp === "number" && Number.isFinite(payload.exp)) {
          return payload.exp;
        }
      }
    }
  } catch {
    return null;
  }
  return null;
}

export async function middleware(request: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.next();
  }

  const allCookies = request.cookies.getAll();
  const hasAuthCookie = allCookies.some(
    (cookie) => SUPABASE_AUTH_TOKEN_COOKIE_RE.test(cookie.name) && Boolean(cookie.value)
  );

  if (!hasAuthCookie) {
    return NextResponse.next();
  }

  // Skip network call to Supabase Auth when the access token still has > 5 minutes of validity.
  // Eliminates redundant Auth hits under viral traffic and prevents 25s middleware timeouts.
  const expSec = readSupabaseTokenExpirySec(allCookies);
  const nowSec = Math.floor(Date.now() / 1000);
  if (expSec !== null && expSec - nowSec > REFRESH_BUFFER_SEC) {
    return NextResponse.next();
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }>) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({
          request: {
            headers: request.headers,
          },
        });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  // Never let a slow Supabase Auth refresh stall middleware past 3.5s
  await Promise.race([
    supabase.auth.getUser().catch(() => null),
    new Promise((resolve) => setTimeout(resolve, MIDDLEWARE_AUTH_TIMEOUT_MS)),
  ]);

  return response;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/create/:path*",
    "/checkout/:path*",
    "/admin/:path*",
    "/auth/:path*",
  ],
};
