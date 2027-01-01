"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { CheckCircle2, Eye, EyeOff, KeyRound, Lock, Mail } from "lucide-react";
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

type AuthMode = "signin" | "signup" | "reset";

export function AuthClient({ supabaseEnabled, devAuthEnabled }: AuthClientProps) {
  const params = useSearchParams();
  const safeNext = sanitizeNextPath(params.get("next"), "/dashboard");
  const callbackError = params.get("error");
  const initialModeParam = params.get("mode");

  const [mode, setMode] = useState<AuthMode>(() => {
    if (initialModeParam === "signin" || initialModeParam === "signup" || initialModeParam === "reset") {
      return initialModeParam;
    }
    // New visitors redirected from /create or /checkout usually need to create an account first
    return safeNext.startsWith("/create") || safeNext.startsWith("/checkout") ? "signup" : "signin";
  });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorAction, setErrorAction] = useState<"signin" | "signup" | null>(null);
  const [error, setError] = useState<string | null>(() =>
    callbackError ? mapSupabaseAuthError(callbackError) : null
  );

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
    setErrorAction(null);
    setNotice(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setErrorAction(null);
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
            const code = (authErr.code || "").toLowerCase();
            const msg = (authErr.message || "").toLowerCase();
            if (code.includes("invalid_credentials") || msg.includes("invalid login credentials")) {
              setErrorAction("signup");
            }
            return;
          }
          // Hard navigation guarantees fresh auth cookies reach SSR (/create, /dashboard) immediately
          window.location.assign(safeNext);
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
            const code = (authErr.code || "").toLowerCase();
            const msg = (authErr.message || "").toLowerCase();
            if (code.includes("user_already_exists") || msg.includes("already registered")) {
              setErrorAction("signin");
            }
            return;
          }

          // Supabase returns an empty identities array when an email already exists and confirm-email is enabled.
          if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
            setError(mapSupabaseAuthError({ code: "user_already_exists" }));
            setErrorAction("signin");
            return;
          }

          if (data.session) {
            window.location.assign(safeNext);
            return;
          }

          setNotice(
            `تم إنشاء حسابك بنجاح! أرسلنا رسالة تفعيل إلى ${cleanEmail} — افتحها واضغط رابط التأكيد للمتابعة.`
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
        window.location.assign(safeNext);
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
    reset: "تعيين أو استعادة كلمة السر",
  };

  const subtitleByMode: Record<AuthMode, string> = {
    signin: "ادخل بإيميلك وكلمة السر لحفظ هداياك وتعديلها ومشاركتها في أي وقت.",
    signup: "أنشئ حساباً جديداً خلال ثوانٍ لتحفظ هداياك وتتابع روابطها من أي جهاز.",
    reset: "أدخل بريدك الإلكتروني لنرسل لك رابط تعيين كلمة سر جديدة لحسابك.",
  };

  const submitLabel = () => {
    if (submitting) return "جاري المتابعة…";
    if (!supabaseEnabled) return "دخول سريع (تطوير محلي)";
    if (mode === "signin") return "تسجيل الدخول";
    if (mode === "signup") return "إنشاء الحساب";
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

        {safeNext.startsWith("/checkout") ? (
          <div className="mt-4 rounded-2xl border border-[var(--accent-gold)]/50 bg-[#FDF8EC] px-3.5 py-2.5 text-xs font-medium leading-relaxed text-[#6B4A14]">
            بعد تسجيل الدخول أو إنشاء حسابك ستنتقل مباشرةً إلى صفحة رفع إيصال التحويل.
          </div>
        ) : null}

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
                className="space-y-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-rose-800"
              >
                <p>{error}</p>
                {errorAction === "signup" ? (
                  <button
                    type="button"
                    onClick={() => switchMode("signup")}
                    className="inline-flex min-h-[34px] items-center rounded-xl bg-white px-3 text-xs font-bold text-[var(--accent-primary)] shadow-2xs ring-1 ring-rose-200 hover:bg-rose-100/50"
                  >
                    مستخدم جديد؟ اضغط هنا لإنشاء حساب جديد ←
                  </button>
                ) : errorAction === "signin" ? (
                  <button
                    type="button"
                    onClick={() => switchMode("signin")}
                    className="inline-flex min-h-[34px] items-center rounded-xl bg-white px-3 text-xs font-bold text-[var(--accent-primary)] shadow-2xs ring-1 ring-rose-200 hover:bg-rose-100/50"
                  >
                    انتقل إلى تسجيل الدخول بهذا البريد ←
                  </button>
                ) : null}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-[48px] w-full items-center justify-center rounded-full bg-[var(--accent-primary)] text-sm font-bold text-white transition-colors hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
            >
              {submitLabel()}
            </button>

            {supabaseEnabled && mode === "reset" ? (
              <div className="border-t border-[var(--border-subtle)] pt-4 text-center">
                <button
                  type="button"
                  onClick={() => switchMode("signin")}
                  className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>العودة للدخول بكلمة السر</span>
                </button>
              </div>
            ) : null}
          </form>
        )}
      </div>
    </div>
  );
}
