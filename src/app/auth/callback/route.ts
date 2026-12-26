import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";
import { hasSupabaseConfig } from "@/lib/config";
import { sanitizeNextPath } from "@/lib/auth-errors";

const VALID_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const typeParam = searchParams.get("type");
  const errorParam = searchParams.get("error_code") || searchParams.get("error");
  const safeNext = sanitizeNextPath(searchParams.get("next"), "/dashboard");

  if (errorParam) {
    return NextResponse.redirect(
      `${origin}/auth?error=${encodeURIComponent(errorParam)}&next=${encodeURIComponent(safeNext)}`
    );
  }

  if (hasSupabaseConfig() && (code || (tokenHash && typeParam && VALID_OTP_TYPES.has(typeParam as EmailOtpType)))) {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll: () => cookieStore.getAll(),
          setAll: (list: Array<{ name: string; value: string; options: CookieOptions }>) => {
            list.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          },
        },
      }
    );

    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) {
        return NextResponse.redirect(
          `${origin}/auth?error=${encodeURIComponent(error.code || "callback_failed")}&next=${encodeURIComponent(safeNext)}`
        );
      }
    } else if (tokenHash && typeParam) {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type: typeParam as EmailOtpType,
      });
      if (error) {
        return NextResponse.redirect(
          `${origin}/auth?error=${encodeURIComponent(error.code || "otp_expired")}&next=${encodeURIComponent(safeNext)}`
        );
      }
    }
  }

  return NextResponse.redirect(`${origin}${safeNext}`);
}
