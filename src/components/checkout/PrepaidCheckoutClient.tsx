"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ImagePlus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Upload,
  XCircle,
} from "lucide-react";
import { uploadMediaFile } from "@/lib/client-upload";
import type { OrderStatus, PaymentProviderType } from "@/lib/db/types";
import { compressImageFile } from "@/lib/image-compress";
import { getDefaultSiteSettings, type SiteSettings } from "@/lib/site-settings";

export interface PrepaidOrderSummary {
  id: string;
  amountEgp: number;
  provider: PaymentProviderType;
  senderRef: string | null;
  receiptUrl: string;
  status: OrderStatus;
  adminNote: string | null;
  createdAt: string;
}

export interface PrepaidCheckoutState {
  approvedCreditsCount: number;
  pendingOrder: PrepaidOrderSummary | null;
  latestRejectedOrder: PrepaidOrderSummary | null;
  amountEgp: number;
  canCreateFree: boolean;
  quotaReached: boolean;
  maxActiveGifts: number;
}

interface PrepaidCheckoutClientProps {
  initialState: PrepaidCheckoutState;
  siteSettings?: SiteSettings;
  templateParam?: string | null;
}

export function PrepaidCheckoutClient({
  initialState,
  siteSettings,
  templateParam = null,
}: PrepaidCheckoutClientProps) {
  const cfg = siteSettings ?? getDefaultSiteSettings();
  const [state, setState] = useState<PrepaidCheckoutState>(initialState);
  const [refreshing, setRefreshing] = useState(false);
  const [provider, setProvider] = useState<PaymentProviderType>("instapay");
  const [senderRef, setSenderRef] = useState("");
  const [receiptMediaId, setReceiptMediaId] = useState<string | null>(null);
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const createHref = templateParam
    ? `/create?template=${encodeURIComponent(templateParam)}`
    : "/create";

  const refreshState = useCallback(async (silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      const res = await fetch("/api/orders?mode=prepaid", { cache: "no-store" });
      if (!res.ok) {
        if (!silent) setError("تعذّر تحديث حالة التحويل");
        return;
      }
      const json = (await res.json()) as PrepaidCheckoutState;
      setState(json);
      setError(null);
    } catch {
      if (!silent) setError("حدث خطأ في الاتصال");
    } finally {
      if (!silent) setRefreshing(false);
    }
  }, []);

  // Auto-poll every 15s while waiting for admin approval and page is visible
  useEffect(() => {
    if (!state.pendingOrder || state.approvedCreditsCount > 0) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshState(true);
      }
    }, 15_000);
    return () => window.clearInterval(id);
  }, [state.pendingOrder, state.approvedCreditsCount, refreshState]);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleReceiptUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const compressed = await compressImageFile(file, {
        maxDimension: 1200,
        quality: 0.75,
        targetBytes: 220_000,
      });
      const media = await uploadMediaFile({
        blob: compressed.blob,
        filename: compressed.filename,
        kind: "payment_receipt",
        fallbackError: "فشل رفع إيصال التحويل",
      });
      setReceiptMediaId(media.id);
      setReceiptPreviewUrl(media.previewUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "فشل رفع إيصال التحويل");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!receiptMediaId) {
      setError("يرجى رفع صورة إيصال التحويل أولاً للتأكيد.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          receiptMediaId,
          senderRef: senderRef.trim(),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(json.error || "تعذّر إرسال إيصال التحويل");
        return;
      }
      setReceiptMediaId(null);
      setReceiptPreviewUrl(null);
      setSenderRef("");
      await refreshState(false);
    } catch {
      setError("تعذّر الاتصال بالسيرفر");
    } finally {
      setSubmitting(false);
    }
  };

  const vfNumber = cfg.pricing.vodafoneCashNumber;
  const instaAddr = cfg.pricing.instaPayAddress;
  const currency = cfg.pricing.currencyAr;

  // State 1: Admin confirmed transfer — Studio unlocked!
  if (state.approvedCreditsCount > 0 || state.canCreateFree) {
    return (
      <main id="main-content" className="mx-auto max-w-xl px-4 py-12 sm:px-6">
        <div className="rounded-3xl border border-emerald-200 bg-white p-7 text-center shadow-sm sm:p-9">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
          </div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
            {state.approvedCreditsCount > 0
              ? "تم تأكيد تحويلك بنجاح! 🎉"
              : "يمكنك تصميم هديتك الآن! 🎉"}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            {state.approvedCreditsCount > 0
              ? "تم فتح استوديو تصميم الهدية لحسابك — ابدأ الآن باختيار القالب وتخصيص الصور والرسالة ونشر هديتك مباشرةً."
              : "حسابك مؤهّل لإنشاء هديتك الآن بدون دفع إضافي."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href={createHref}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[var(--accent-primary)] px-7 text-sm font-bold text-white shadow-md hover:bg-[var(--accent-primary-hover)]"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>ابدأ تصميم هديتك الآن</span>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex min-h-[48px] items-center rounded-full border border-[var(--border-subtle)] px-6 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
            >
              العودة إلى هداياي
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // State 2: Receipt uploaded — Waiting for admin confirmation (builder remains locked)
  if (state.pendingOrder) {
    return (
      <main id="main-content" className="mx-auto max-w-xl px-4 py-12 sm:px-6">
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-white p-7 text-center shadow-sm sm:p-9">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-800">
            <Clock className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
            تم استلام إيصال التحويل!
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            جاري مراجعة تحويل مبلغ{" "}
            <strong>
              {state.pendingOrder.amountEgp} {currency}
            </strong>{" "}
            عبر{" "}
            <strong>
              {state.pendingOrder.provider === "instapay" ? "انستا باي" : "فودافون كاش"}
            </strong>{" "}
            من قِبل الإدارة. بمجرد التأكيد سيُفتح لك استوديو تصميم الهدية تلقائياً.
          </p>

          <div className="mx-auto mt-5 max-w-xs overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-2">
            <img
              src={state.pendingOrder.receiptUrl}
              alt="إيصال التحويل المرفوع"
              className="max-h-48 w-full rounded-xl object-contain"
            />
          </div>

          <p className="mt-4 text-xs text-[var(--text-secondary)]">
            يتم التحقق تلقائياً من حالة التأكيد كل 15 ثانية، أو اضغط الزر بالأسفل للتحديث فوراً.
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              disabled={refreshing}
              onClick={() => void refreshState(false)}
              className="inline-flex min-h-[46px] items-center gap-1.5 rounded-full bg-[var(--surface-ink)] px-6 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} aria-hidden="true" />
              <span>{refreshing ? "جاري التحقق…" : "تحديث حالة التأكيد"}</span>
            </button>
            <Link
              href="/dashboard"
              className="inline-flex min-h-[46px] items-center rounded-full border border-[var(--border-subtle)] px-6 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
            >
              العودة إلى هداياي
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // State 3: Active gift quota reached
  if (state.quotaReached) {
    return (
      <main id="main-content" className="mx-auto max-w-xl px-4 py-12 sm:px-6">
        <div className="rounded-3xl border border-amber-200 bg-white p-7 text-center shadow-sm sm:p-9">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-800">
            <AlertTriangle className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            وصلت للحد الأقصى للهدايا النشطة ({state.maxActiveGifts})
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            احذف هدية قديمة من صفحة <strong>هداياي</strong> أولاً قبل الدفع لإنشاء هدية جديدة.
          </p>
          <div className="mt-6">
            <Link
              href="/dashboard"
              className="inline-flex min-h-[46px] items-center rounded-full bg-[var(--accent-primary)] px-7 text-sm font-bold text-white hover:bg-[var(--accent-primary-hover)]"
            >
              الانتقال إلى هداياي
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // State 4: Upload payment receipt before creating gift
  return (
    <main id="main-content" className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
            إتمام التحويل ورفع الإيصال
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            ارفع إيصال التحويل الآن — وبمجرد تأكيد الإدارة سيُفتح لك استوديو تصميم هديتك فوراً.
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--accent-gold)]/50 bg-[#FDF8EC] px-4 py-2 text-center">
          <p className="text-[11px] font-medium text-[#7D5618]">المبلغ المطلوب</p>
          <p className="font-display text-2xl font-bold text-[var(--accent-primary)]">
            {state.amountEgp} {currency}
          </p>
        </div>
      </div>

      {state.latestRejectedOrder ? (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"
        >
          <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" aria-hidden="true" />
          <div>
            <p className="font-bold">لم يتم قبول الإيصال السابق</p>
            <p className="mt-0.5 text-xs">
              {state.latestRejectedOrder.adminNote ||
                "يرجى التأكد من وضوح صورة إيصال التحويل وإعادة الرفع."}
            </p>
          </div>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {error}
        </div>
      ) : null}

      <form
        onSubmit={handleSubmitOrder}
        className="space-y-6 rounded-3xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs sm:p-7"
      >
        {/* Step 1: Choose Payment Method */}
        <div>
          <p className="mb-2.5 text-sm font-bold text-[var(--text-primary)]">
            1. اختر وسيلة التحويل ({state.amountEgp} {currency})
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(
              [
                {
                  id: "instapay",
                  title: "انستا باي (InstaPay)",
                  subtitle: "تحويل فوري بدون رسوم إضافية",
                },
                {
                  id: "vodafone_cash",
                  title: "فودافون كاش (Vodafone Cash)",
                  subtitle: "تحويل محفظة من أي موبايل",
                },
              ] as const
            ).map((method) => {
              const active = provider === method.id;
              return (
                <button
                  key={method.id}
                  type="button"
                  onClick={() => setProvider(method.id)}
                  className={`flex flex-col items-start rounded-2xl border p-4 text-start transition-all ${
                    active
                      ? "border-[var(--accent-primary)] bg-[#FDF6F8] ring-2 ring-[var(--accent-primary)]/15"
                      : "border-[var(--border-subtle)] bg-white hover:bg-[var(--surface-muted)]/40"
                  }`}
                >
                  <span className="text-sm font-bold text-[var(--text-primary)]">
                    {method.title}
                  </span>
                  <span className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    {method.subtitle}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Transfer Account Details Box */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)]/55 p-4">
          <p className="text-xs font-semibold text-[var(--text-secondary)]">
            {provider === "instapay"
              ? "حساب / رقم انستا باي للتحويل:"
              : "رقم محفظة فودافون كاش للتحويل:"}
          </p>
          {(provider === "instapay" ? instaAddr : vfNumber) ? (
            <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-white px-3.5 py-2.5">
              <span dir="ltr" className="font-mono text-base font-bold text-[var(--text-primary)]">
                {provider === "instapay" ? instaAddr : vfNumber}
              </span>
              <button
                type="button"
                onClick={() =>
                  copyText(provider, provider === "instapay" ? instaAddr : vfNumber)
                }
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[var(--surface-ink)] px-3 text-xs font-semibold text-white"
              >
                {copiedKey === provider ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{copiedKey === provider ? "تم النسخ" : "نسخ"}</span>
              </button>
            </div>
          ) : (
            <p className="mt-2 text-xs text-amber-800">
              لم يتم ضبط الرقم بعد من الإدارة — يمكن إضافته من لوحة التحكم في تبويب «الأسعار والدفع».
            </p>
          )}
          <p className="mt-2.5 text-xs text-[var(--text-secondary)]">
            حوّل مبلغ{" "}
            <strong>
              {state.amountEgp} {currency}
            </strong>{" "}
            ثم التقط سكرين شوت واضحة لإيصال التحويل وارفعها بالأسفل.
          </p>
        </div>

        {/* Step 2: Mandatory Receipt Upload */}
        <div className="space-y-3">
          <p className="text-sm font-bold text-[var(--text-primary)]">
            2. ارفع صورة إيصال التحويل <span className="text-rose-700">(إلزامي)</span>
          </p>

          {receiptPreviewUrl ? (
            <div className="space-y-2 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3">
              <img
                src={receiptPreviewUrl}
                alt="معاينة إيصال التحويل"
                className="mx-auto max-h-56 rounded-xl object-contain"
              />
              <div className="flex justify-center">
                <label className="cursor-pointer text-xs font-semibold text-[var(--accent-primary)] underline">
                  تغيير صورة الإيصال
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={handleReceiptUpload}
                    disabled={uploading}
                  />
                </label>
              </div>
            </div>
          ) : (
            <label className="flex min-h-[130px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-6 text-center transition-colors hover:border-[var(--accent-primary)]">
              <ImagePlus className="h-8 w-8 text-[var(--accent-primary)]" aria-hidden="true" />
              <span className="text-sm font-semibold text-[var(--text-primary)]">
                {uploading ? "جاري رفع الإيصال…" : "اضغط لرفع صورة إيصال التحويل"}
              </span>
              <span className="text-xs text-[var(--text-secondary)]">JPG / PNG / WebP</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={handleReceiptUpload}
                disabled={uploading}
              />
            </label>
          )}
        </div>

        {/* Optional Reference / Phone */}
        <label className="block text-sm font-semibold text-[var(--text-primary)]">
          رقم الهاتف أو الحساب المحوّل منه (اختياري — يُسرّع التأكيد)
          <input
            type="text"
            maxLength={80}
            placeholder="مثلاً: 010xxxxxxxx أو user@instapay"
            value={senderRef}
            onChange={(e) => setSenderRef(e.target.value)}
            className="mt-1.5 min-h-[46px] w-full rounded-2xl border border-[var(--border-subtle)] px-4 text-sm outline-none focus:border-[var(--accent-primary)]"
          />
        </label>

        <div className="flex items-center gap-2 rounded-2xl bg-[var(--surface-muted)]/60 px-4 py-3 text-xs text-[var(--text-secondary)]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
          <span>
            بعد تأكيد الإدارة لإيصال التحويل يُفتح لك استوديو التصميم فوراً وتُنشر هديتك مباشرةً بدون
            أي خطوات دفع إضافية.
          </span>
        </div>

        <button
          type="submit"
          disabled={submitting || uploading || !receiptMediaId}
          className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-[var(--accent-primary)] text-sm font-bold text-white shadow-lg hover:bg-[var(--accent-primary-hover)] disabled:opacity-50"
        >
          <Upload className="h-4 w-4" aria-hidden="true" />
          <span>{submitting ? "جاري الإرسال…" : "إرسال إيصال التحويل للتأكيد"}</span>
        </button>
      </form>
    </main>
  );
}
