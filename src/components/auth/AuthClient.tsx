"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { CheckCircle2, Eye, EyeOff, KeyRound, Lock, Mail, Sparkles } from "lucide-react";
import { APP_CONFIG } from "@/lib/config";
import {
  mapSupabaseAuthError,
  MIN_PASSWORD_LENGTH,
  sanitizeNextPath,
  validatePasswordStrength,
} from "@/lib/auth-errors";
import { BrandMark } from "@/components/ui/BrandLogo";

interface AuthClientProps {
  supabaseEnabled: boolean;
  devAuthEnabled: boolean;
}

type AuthMode = "signin" | "signup" | "magic" | "reset";

export function AuthClient({ supabaseEnabled, devAuthEnabled }: AuthClientProps) {
  const router = useRouter();
  const params = useSearchParams();
  const safeNext = sanitizeNextPath(params.get("next"), "/dashboard");
  const callbackError = params.get("error");

  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(() =>
    callbackError ? mapSupabaseAuthError(callbackError) : null
  );

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
    setNotice(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);

    const cleanEmail = email.trim().toLowerCase();

    try {
      if (supabaseEnabled) {
        const supabase = createBrowserClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        );

        if (mode === "signin") {
          const { error: authErr } = await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password,
          });
          if (authErr) {
            setError(mapSupabaseAuthError(authErr));
            return;
          }
          router.push(safeNext);
          router.refresh();
          return;
        }

        if (mode === "signup") {
          const passwordIssue = validatePasswordStrength(password);
          if (passwordIssue) {
            setError(passwordIssue);
            return;
          }
          if (password !== confirmPassword) {
            setError("كلمتا السر غير متطابقتين.");
            return;
          }

          const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
          const { data, error: authErr } = await supabase.auth.signUp({
            email: cleanEmail,
            password,
            options: { emailRedirectTo: redirectTo },
          });

          if (authErr) {
            setError(mapSupabaseAuthError(authErr));
            return;
          }

          // Supabase returns an empty identities array when an email already exists and confirm-email is enabled.
          if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
            setError(mapSupabaseAuthError({ code: "user_already_exists" }));
            return;
          }

          if (data.session) {
            router.push(safeNext);
            router.refresh();
            return;
          }

          setNotice(
            `تم إنشاء حسابك بنجاح! أرسلنا رسالة تفعيل إلى ${cleanEmail} — افتحها واضغط رابط التأكيد للمتابعة.`
          );
          return;
        }

        if (mode === "magic") {
          const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
          const { error: authErr } = await supabase.auth.signInWithOtp({
            email: cleanEmail,
            options: { emailRedirectTo: redirectTo },
          });
          if (authErr) {
            setError(mapSupabaseAuthError(authErr));
            return;
          }
          setNotice(
            `أرسلنا رابط الدخول إلى ${cleanEmail}. افتح أحدث رسالة في بريدك واضغط الرابط للمتابعة.`
          );
          return;
        }

        if (mode === "reset") {
          const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent("/auth/reset-password")}`;
          const { error: authErr } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
            redirectTo,
          });
          if (authErr) {
            setError(mapSupabaseAuthError(authErr));
            return;
          }
          setNotice(
            `أرسلنا رابط تعيين كلمة سر جديدة إلى ${cleanEmail}. افتح أحدث رسالة في بريدك لتعيين كلمة السر.`
          );
          return;
        }
      }

      if (devAuthEnabled) {
        const res = await fetch("/api/auth/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: cleanEmail }),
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

  const headingByMode: Record<AuthMode, string> = {
    signin: `سجّل دخولك إلى ${APP_CONFIG.brandNameAr}`,
    signup: `أنشئ حسابك في ${APP_CONFIG.brandNameAr}`,
    magic: "الدخول برابط على البريد",
    reset: "تعيين أو استعادة كلمة السر",
  };

  const subtitleByMode: Record<AuthMode, string> = {
    signin: "ادخل بإيميلك وكلمة السر لحفظ هداياك وتعديلها ومشاركتها في أي وقت.",
    signup: "أنشئ حساباً جديداً خلال ثوانٍ لتحفظ هداياك وتتابع روابطها من أي جهاز.",
    magic: "سنرسل لك رابط دخول لمرة واحدة على بريدك الإلكتروني بدون كلمة سر.",
    reset: "أدخل بريدك الإلكتروني لنرسل لك رابط تعيين كلمة سر جديدة لحسابك.",
  };

  const submitLabel = () => {
    if (submitting) return "جاري المتابعة…";
    if (!supabaseEnabled) return "دخول سريع (تطوير محلي)";
    if (mode === "signin") return "تسجيل الدخول";
    if (mode === "signup") return "إنشاء الحساب";
    if (mode === "magic") return "أرسل رابط الدخول";
    return "أرسل رابط تعيين كلمة السر";
  };

  return (
    <div className="mx-auto flex min-h-[75dvh] max-w-md items-center px-4 py-10 sm:py-12">
      <div className="w-full rounded-3xl border border-[var(--border-subtle)] bg-white p-6 shadow-sm sm:p-9">
        <div className="mb-4 flex items-center">
          <BrandMark size={50} />
        </div>

        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
          {headingByMode[mode]}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
          {subtitleByMode[mode]}
        </p>

        {supabaseEnabled ? (
          <div
            role="tablist"
            aria-label="طريقة المصادقة"
            className="mt-5 grid grid-cols-2 gap-1.5 rounded-2xl bg-[var(--surface-muted)] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signin"}
              onClick={() => switchMode("signin")}
              className={`min-h-[42px] rounded-xl text-xs font-bold transition-all sm:text-sm ${
                mode === "signin"
                  ? "bg-white text-[var(--text-primary)] shadow-xs"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              تسجيل الدخول
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              onClick={() => switchMode("signup")}
              className={`min-h-[42px] rounded-xl text-xs font-bold transition-all sm:text-sm ${
                mode === "signup"
                  ? "bg-white text-[var(--text-primary)] shadow-xs"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              حساب جديد
            </button>
          </div>
        ) : null}

        {devAuthEnabled && !supabaseEnabled ? (
          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            وضع التطوير المحلي مفعّل: سيتم تسجيل الدخول مباشرةً بدون إرسال إيميل خارجي. (للتجربة كأدمن استخدم الإيميل المحدد في <code dir="ltr">ADMIN_EMAILS</code>).
          </div>
        ) : null}

        {notice ? (
          <div
            role="status"
            className="mt-6 space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
          >
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
              <p className="leading-relaxed">{notice}</p>
            </div>
            <button
              type="button"
              onClick={() => switchMode("signin")}
              className="inline-flex min-h-[38px] items-center rounded-full bg-white px-4 text-xs font-bold text-emerald-900 shadow-2xs hover:bg-emerald-100/60"
            >
              العودة لتسجيل الدخول
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <label className="block text-sm font-semibold text-[var(--text-primary)]">
              البريد الإلكتروني
              <div className="relative mt-1.5">
                <Mail
                  className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
                  aria-hidden="true"
                />
                <input
                  type="email"
                  required
                  dir="ltr"
                  autoComplete="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="min-h-[48px] w-full rounded-2xl border border-[var(--border-subtle)] bg-white ps-10 pe-4 text-sm outline-none transition-colors focus:border-[var(--accent-primary)]"
                />
              </div>
            </label>

            {supabaseEnabled && (mode === "signin" || mode === "signup") ? (
              <label className="block text-sm font-semibold text-[var(--text-primary)]">
                <span className="flex items-center justify-between gap-2">
                  <span>كلمة السر</span>
                  {mode === "signin" ? (
                    <button
                      type="button"
                      onClick={() => switchMode("reset")}
                      className="inline-flex min-h-[36px] -my-2 items-center px-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                    >
                      نسيت كلمة السر؟
                    </button>
                  ) : (
                    <span className="text-[11px] font-normal text-[var(--text-secondary)]">
                      {MIN_PASSWORD_LENGTH} أحرف على الأقل
                    </span>
                  )}
                </span>
                <div className="relative mt-1.5">
                  <Lock
                    className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
                    aria-hidden="true"
                  />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={mode === "signup" ? MIN_PASSWORD_LENGTH : 1}
                    dir="ltr"
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="min-h-[48px] w-full rounded-2xl border border-[var(--border-subtle)] bg-white ps-10 pe-11 text-sm outline-none transition-colors focus:border-[var(--accent-primary)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "إخفاء كلمة السر" : "إظهار كلمة السر"}
                    className="absolute end-2 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </label>
            ) : null}

            {supabaseEnabled && mode === "signup" ? (
              <label className="block text-sm font-semibold text-[var(--text-primary)]">
                تأكيد كلمة السر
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
                    className="min-h-[48px] w-full rounded-2xl border border-[var(--border-subtle)] bg-white ps-10 pe-4 text-sm outline-none transition-colors focus:border-[var(--accent-primary)]"
                  />
                </div>
              </label>
            ) : null}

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
              className="flex min-h-[48px] w-full items-center justify-center rounded-full bg-[var(--accent-primary)] text-sm font-bold text-white transition-colors hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
            >
              {submitLabel()}
            </button>

            {supabaseEnabled ? (
              <div className="border-t border-[var(--border-subtle)] pt-4 text-center">
                {mode === "magic" || mode === "reset" ? (
                  <button
                    type="button"
                    onClick={() => switchMode("signin")}
                    className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>العودة للدخول بكلمة السر</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => switchMode("magic")}
                    className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-primary)]"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>أو الدخول برابط سحري على البريد (بدون كلمة سر)</span>
                  </button>
                )}
              </div>
            ) : null}
          </form>
        )}
      </div>
    </div>
  );
}
