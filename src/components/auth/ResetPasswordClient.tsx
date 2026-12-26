"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { CheckCircle2, Eye, EyeOff, KeyRound, Lock } from "lucide-react";
import {
  mapSupabaseAuthError,
  MIN_PASSWORD_LENGTH,
  validatePasswordStrength,
} from "@/lib/auth-errors";
import { BrandMark } from "@/components/ui/BrandLogo";

interface ResetPasswordClientProps {
  userEmail: string;
  supabaseEnabled: boolean;
}

export function ResetPasswordClient({ userEmail, supabaseEnabled }: ResetPasswordClientProps) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!supabaseEnabled) {
      setError("تعيين كلمة السر متاح فقط عند تفعيل Supabase.");
      return;
    }

    const strengthErr = validatePasswordStrength(password);
    if (strengthErr) {
      setError(strengthErr);
      return;
    }

    if (password !== confirmPassword) {
      setError("كلمتا السر غير متطابقتين.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );
      const { error: updateErr } = await supabase.auth.updateUser({ password });
      if (updateErr) {
        setError(mapSupabaseAuthError(updateErr));
        return;
      }
      setSaved(true);
      setTimeout(() => {
        router.push("/dashboard");
        router.refresh();
      }, 1200);
    } catch {
      setError("حدث خطأ غير متوقع، جرّب مرة أخرى.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75dvh] max-w-md items-center px-4 py-10 sm:py-12">
      <div className="w-full rounded-3xl border border-[var(--border-subtle)] bg-white p-6 shadow-sm sm:p-9">
        <div className="mb-4 flex items-center">
          <BrandMark size={48} />
        </div>
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
          تعيين كلمة السر
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
          للحساب <strong dir="ltr" className="text-[var(--text-primary)]">{userEmail}</strong> — بعد حفظ كلمة السر ستتمكن من الدخول مباشرةً بدون انتظار أي إيميل.
        </p>

        {saved ? (
          <div
            role="status"
            className="mt-6 space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
          >
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
              <p>تم حفظ كلمة السر بنجاح! جاري تحويلك إلى لوحة هداياك…</p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <label className="block text-sm font-semibold text-[var(--text-primary)]">
              <span className="flex items-center justify-between gap-2">
                <span>كلمة السر الجديدة</span>
                <span className="text-[11px] font-normal text-[var(--text-secondary)]">
                  {MIN_PASSWORD_LENGTH} أحرف على الأقل
                </span>
              </span>
              <div className="relative mt-1.5">
                <Lock
                  className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
                  aria-hidden="true"
                />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={MIN_PASSWORD_LENGTH}
                  dir="ltr"
                  autoComplete="new-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="min-h-[48px] w-full rounded-2xl border border-[var(--border-subtle)] bg-white ps-10 pe-11 text-sm outline-none focus:border-[var(--accent-primary)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "إخفاء كلمة السر" : "إظهار كلمة السر"}
                  className="absolute end-2 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>

            <label className="block text-sm font-semibold text-[var(--text-primary)]">
              تأكيد كلمة السر الجديدة
              <div className="relative mt-1.5">
                <KeyRound
                  className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
                  aria-hidden="true"
                />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={MIN_PASSWORD_LENGTH}
                  dir="ltr"
                  autoComplete="new-password"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="min-h-[48px] w-full rounded-2xl border border-[var(--border-subtle)] bg-white ps-10 pe-4 text-sm outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
            </label>

            {error ? (
              <div
                role="alert"
                className="rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-rose-800"
              >
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-[48px] w-full items-center justify-center rounded-full bg-[var(--accent-primary)] text-sm font-bold text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
            >
              {submitting ? "جاري الحفظ…" : "حفظ كلمة السر"}
            </button>

            <div className="text-center">
              <Link
                href="/dashboard"
                className="inline-flex min-h-[38px] items-center text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                العودة إلى هداياي
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
