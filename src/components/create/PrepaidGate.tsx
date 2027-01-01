"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  LogIn,
  ShieldCheck,
  Sparkles,
  Upload,
  XCircle,
} from "lucide-react";
import type { SiteSettings } from "@/lib/site-settings";
import { isEffectiveFreePromoActive } from "@/lib/site-settings";

interface PrepaidGateProps {
  isLoggedIn: boolean;
  siteSettings: SiteSettings;
  nextHref: string;
  demoSlug: string;
  usedFreeQuota?: number;
  rejectedNote?: string | null;
  quotaReached?: boolean;
}

export function PrepaidGate({
  isLoggedIn,
  siteSettings,
  nextHref,
  demoSlug,
  usedFreeQuota = 0,
  rejectedNote = null,
  quotaReached = false,
}: PrepaidGateProps) {
  const price = siteSettings.pricing.templatePriceEgp;
  const currency = siteSettings.pricing.currencyAr;
  const usedFreeGift = usedFreeQuota > 0 && isEffectiveFreePromoActive(siteSettings);

  return (
    <div className="mx-auto flex min-h-[76dvh] max-w-xl items-center justify-center px-4 py-10 sm:px-6">
      <section className="w-full overflow-hidden rounded-[2rem] border border-[var(--border-subtle)] bg-white shadow-xl shadow-[#18131a]/[0.06]">
        <div className="bg-gradient-to-l from-[#240B14] via-[#3A1120] to-[#240B14] px-6 py-7 text-center text-[#FDF6F0] sm:px-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold text-[#F0CB84]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{usedFreeGift ? "استخدمت هديتك المجانية" : "اصنع هديتك الرقمية"}</span>
          </span>
          <h1 className="mt-3 font-display text-2xl font-bold leading-snug text-white sm:text-3xl">
            سعر الهدية {price} {currency}
          </h1>
          <p className="mt-1.5 text-xs text-white/80 sm:text-sm">
            دفع لمرة واحدة قبل التصميم — بدون اشتراكات أو مصاريف مخفية
          </p>
        </div>

        <div className="space-y-5 p-6 sm:p-8">
          {rejectedNote ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs leading-relaxed text-rose-900 sm:text-sm"
            >
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" aria-hidden="true" />
              <div>
                <p className="font-bold">لم يتم قبول الإيصال السابق</p>
                <p className="mt-0.5 text-xs">{rejectedNote}</p>
              </div>
            </div>
          ) : null}

          {quotaReached ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900 sm:text-sm"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <div>
                <p className="font-bold">وصلت للحد الأقصى للهدايا النشطة</p>
                <p className="mt-0.5 text-xs">
                  لديك بالفعل {siteSettings.quotas.maxActiveGiftsPerUser} هدايا نشطة. احذف هدية قديمة من صفحة{" "}
                  <strong>هداياي</strong> قبل الدفع لهدية جديدة.
                </p>
              </div>
            </div>
          ) : null}

          <div className="space-y-3">
            <p className="text-xs font-bold text-[var(--text-secondary)]">
              خطوات إنشاء هديتك:
            </p>
            <ol className="space-y-3 text-xs leading-relaxed text-[var(--text-primary)] sm:text-sm">
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)]/10 text-xs font-bold text-[var(--accent-primary)]">
                  1
                </span>
                <span>
                  <strong>الموافقة على السعر{!isLoggedIn ? " وتسجيل الدخول" : ""}:</strong> وافق على
                  تكلفة الهدية ({price} {currency})
                  {!isLoggedIn ? " وسجّل دخولك أو أنشئ حسابك في ثوانٍ." : " للانتقال لصفحة التحويل."}
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)]/10 text-xs font-bold text-[var(--accent-primary)]">
                  2
                </span>
                <span>
                  <strong>التحويل ورفع الإيصال:</strong> حوّل المبلغ عبر{" "}
                  <strong>إنستاباي أو فودافون كاش</strong> وارفع صورة إيصال التحويل.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700">
                  3
                </span>
                <span>
                  <strong>تأكيد الإدارة وفتح الاستوديو:</strong> بمجرد تأكيد التحويل يُفتح لك
                  استوديو تصميم الهدية لاختيار القالب وإضافة صورك وصوتك ونشر الرابط وQR Code فوراً.
                </span>
              </li>
            </ol>
          </div>

          <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3.5 text-xs text-[var(--text-secondary)]">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]"
              aria-hidden="true"
            />
            <span>
              تشمل الهدية جميع القوالب، الصور، الرسالة الصوتية، كلمة السر، بطاقة الخدش، ورابط خاص
              مع QR Code — مع إمكانية التعديل لاحقاً مجاناً.
            </span>
          </div>

          <div className="flex flex-col gap-2.5 pt-1">
            {!quotaReached ? (
              <Link
                href={nextHref}
                className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent-primary)] px-6 text-sm font-bold text-white shadow-md transition-colors hover:bg-[var(--accent-primary-hover)]"
              >
                {isLoggedIn ? (
                  <Upload className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {isLoggedIn
                    ? `موافق، الانتقال لرفع إيصال التحويل (${price} ${currency})`
                    : `موافق، المتابعة لتسجيل الدخول والدفع (${price} ${currency})`}
                </span>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : null}

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Link
                href={`/demo/${demoSlug}`}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-white px-4 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-muted)]"
              >
                <Eye className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                <span>جرّب الديمو الحي</span>
              </Link>
              <Link
                href={isLoggedIn ? "/dashboard" : "/"}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-4 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-muted)]"
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                <span>{isLoggedIn ? "العودة إلى هداياي" : "العودة للرئيسية"}</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
