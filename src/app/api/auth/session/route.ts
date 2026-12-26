import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createDevSessionToken,
  DEV_AUTH_COOKIE,
  getSession,
} from "@/lib/auth";
import {
  allowLocalDevAuth,
  hasSupabaseConfig,
  isAdminEmail,
  isProductionRuntime,
} from "@/lib/config";
import { dbRepo } from "@/lib/db";
import { createServerClient, type CookieOptions } from "@supabase/ssr";

const devLoginSchema = z.object({
  email: z.string().trim().email("اكتب بريداً إلكترونياً صحيحاً"),
});

export async function GET() {
  const session = await getSession();
  return NextResponse.json({
    session,
    supabaseEnabled: hasSupabaseConfig(),
    devAuthEnabled: allowLocalDevAuth() && !hasSupabaseConfig() && !isProductionRuntime(),
  });
}

export async function POST(request: Request) {
  if (hasSupabaseConfig() || !allowLocalDevAuth() || isProductionRuntime()) {
    return NextResponse.json(
      { error: "تسجيل الدخول المحلي غير مفعّل في هذه البيئة" },
      { status: 403 }
    );
  }
  const body = await request.json().catch(() => null);
  const parsed = devLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "إيميل غير صالح" }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const token = createDevSessionToken(email);
  const res = NextResponse.json({ ok: true, email, role: isAdminEmail(email) ? "admin" : "user" });
  res.cookies.set(DEV_AUTH_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
    maxAge: 7 * 86400,
  });

  // Warm profile immediately
  const fakeUserSession = await getSession();
  if (fakeUserSession) {
    await dbRepo.ensureProfile(fakeUserSession.userId, email, fakeUserSession.role);
  }
  return res;
}

export async function DELETE() {
  const cookieStore = await cookies();
  if (hasSupabaseConfig()) {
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
    await supabase.auth.signOut();
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.delete(DEV_AUTH_COOKIE);
  return res;
}
