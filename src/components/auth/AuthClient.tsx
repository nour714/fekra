"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { Mail, Sparkles } from "lucide-react";
import { APP_CONFIG } from "@/lib/config";

interface AuthClientProps {
  supabaseEnabled: boolean;
  devAuthEnabled: boolean;
}

export function AuthClient({ supabaseEnabled, devAuthEnabled }: AuthClientProps) {
  const router = useRouter();
  const params = useSearchParams();
  const nextPath = params.get("next") || "/dashboard";
  const safeNext = nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/dashboard";

  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (supabaseEnabled) {
        const supabase = createBrowserClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        );
        const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
        const { error: authErr } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: { emailRedirectTo: redirectTo },
        });
        if (authErr) {
          setError("تعذّر إرسال رابط الدخول. تأكد من الإيميل وجرّب مرة أخرى.");
          return;
        }
        setSent(true);
        return;
      }

      if (devAuthEnabled) {
        const res = await fetch("/api/auth/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim() }),
        });
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        if (!res.ok) {
          setError(data.error || "تعذّر تسجيل الدخول");
          return;
        }
        router.push(safeNext);
        router.refresh();
        return;
      }

      setError("إعدادات المصادقة غير مفعّلة بعد على الخادم.");
    } catch {
      setError("حدث خطأ غير متوقع، جرّب مرة أخرى.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75dvh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-3xl border border-[var(--border-subtle)] bg-white p-7 shadow-sm sm:p-9">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-muted)] text-[var(--accent-primary)]">
          <Sparkles className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
          سجّل دخولك إلى {APP_CONFIG.brandNameAr}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
          بدون كلمات سر — فقط أدخل إيميلك لحفظ هداياك وتعديلها أو حذفها في أي وقت.
        </p>

        {devAuthEnabled && !supabaseEnabled ? (
          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            وضع التطوير المحلي مفعّل: سيتم تسجيل الدخول مباشرةً بدون إرسال إيميل خارجي. (للتجربة كأدمن استخدم الإيميل المحدد في <code dir="ltr">ADMIN_EMAILS</code>).
          </div>
        ) : null}

        {sent ? (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            أرسلنا رابط الدخول إلى <strong dir="ltr">{email}</strong>. افتح بريدك واضغط الرابط للمتابعة.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <label className="block text-sm font-semibold">
              البريد الإلكتروني
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
                  type="email"
                  required
                  dir="ltr"
                  autoComplete="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="min-h-[48px] w-full rounded-2xl border border-[var(--border-subtle)] ps-10 pe-4 text-sm outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
            </label>

            {error ? (
              <p role="alert" className="text-xs font-medium text-rose-700">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-[48px] w-full items-center justify-center rounded-full bg-[var(--accent-primary)] text-sm font-bold text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
            >
              {submitting
                ? "جاري المتابعة…"
                : supabaseEnabled
                  ? "أرسل رابط الدخول"
                  : "دخول سريع (تطوير محلي)"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
