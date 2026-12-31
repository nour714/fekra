"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ImagePlus,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Upload,
  XCircle,
} from "lucide-react";
import { APP_CONFIG } from "@/lib/config";
import type { OrderStatus, PaymentProviderType } from "@/lib/db/types";
import { compressImageFile } from "@/lib/image-compress";
import { getDefaultSiteSettings, type SiteSettings } from "@/lib/site-settings";
import { getTemplateById } from "@/lib/templates";
import { QrModal } from "../ui/QrModal";

interface CheckoutState {
  gift: {
    id: string;
    status: string;
    publicToken: string;
    customSlug: string | null;
    recipientName: string;
    senderName: string;
    templateId: string;
  };
  order: {
    id: string;
    amountEgp: number;
    provider: PaymentProviderType;
    senderRef: string | null;
    receiptUrl: string;
    status: OrderStatus;
    adminNote: string | null;
    createdAt: string;
  } | null;
  amountEgp: number;
}

export function CheckoutClient({
  giftId,
  siteSettings,
}: {
  giftId: string;
  siteSettings?: SiteSettings;
}) {
  const cfg = siteSettings ?? getDefaultSiteSettings();
  const [data, setData] = useState<CheckoutState | null>(null);
  const [loading, setLoading] = useState(true);
  const [provider, setProvider] = useState<PaymentProviderType>("instapay");
  const [senderRef, setSenderRef] = useState("");
  const [receiptMediaId, setReceiptMediaId] = useState<string | null>(null);
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [qrOpen, setQrOpen] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/orders?giftId=${encodeURIComponent(giftId)}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        setError("تعذّر تحميل بيانات الدفع");
        return;
      }
      setData((await res.json()) as CheckoutState);
      setError(null);
    } catch {
      setError("حدث خطأ في الاتصال");
    } finally {
      setLoading(false);
    }
  }, [giftId]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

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
      const formData = new FormData();
      formData.append("file", compressed.blob, compressed.filename);
      formData.append("kind", "payment_receipt");
      const res = await fetch("/api/media/upload", { method: "POST", body: formData });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        media?: { id: string; previewUrl: string };
      };
      if (!res.ok || !json.media) {
        throw new Error(json.error || "فشل رفع إيصال التحويل");
      }
      setReceiptMediaId(json.media.id);
      setReceiptPreviewUrl(json.media.previewUrl);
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
          giftId,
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
      await loadOrder();
    } catch {
      setError("تعذّر الاتصال بالسيرفر");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center text-sm text-[var(--text-secondary)]">
        جاري تحميل صفحة الدفع…
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="text-sm text-rose-700">{error || "الطلب غير موجود"}</p>
        <Link href="/dashboard" className="mt-4 inline-block text-sm font-bold text-[var(--accent-primary)] underline">
          العودة إلى هداياي
        </Link>
      </div>
    );
  }

  const tpl = getTemplateById(data.gift.templateId);
  const giftUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/g/${data.gift.customSlug || data.gift.publicToken}`
      : `${APP_CONFIG.appUrl}/g/${data.gift.customSlug || data.gift.publicToken}`;

  const vfNumber = cfg.pricing.vodafoneCashNumber;
  const instaAddr = cfg.pricing.instaPayAddress;

  // Already active / approved
  if (data.gift.status === "active") {
    return (
      <main id="main-content" className="mx-auto max-w-xl px-4 py-12 sm:px-6">
        <div className="rounded-3xl border border-emerald-200 bg-white p-7 text-center shadow-sm sm:p-9">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
            تم تفعيل هديتك بنجاح! 🎉
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            هدية <strong>{data.gift.recipientName}</strong> جاهزة الآن للمشاركة عبر الرابط أو الـ QR Code.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => setQrOpen(true)}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[var(--accent-primary)] px-6 text-sm font-bold text-white hover:bg-[var(--accent-primary-hover)]"
            >
              <QrCode className="h-4 w-4" />
              <span>الرابط وQR Code</span>
            </button>
            <Link
              href="/dashboard"
              className="inline-flex min-h-[46px] items-center rounded-full border border-[var(--border-subtle)] px-6 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
            >
              العودة إلى هداياي
            </Link>
          </div>
        </div>
        <QrModal
          open={qrOpen}
          onClose={() => setQrOpen(false)}
          url={giftUrl}
          title={`مشاركة هدية ${data.gift.recipientName}`}
          recipientName={data.gift.recipientName}
        />
      </main>
    );
  }

  // Pending review after uploading receipt
  if (data.order?.status === "pending_review") {
    return (
      <main id="main-content" className="mx-auto max-w-xl px-4 py-12 sm:px-6">
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-white p-7 text-center shadow-sm sm:p-9">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-800">
            <Clock className="h-7 w-7" />
          </div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
            تم استلام إيصال التحويل!
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            جاري التأكد من تحويل مبلغ <strong>{data.order.amountEgp} ج.م</strong> عبر{" "}
            <strong>{data.order.provider === "instapay" ? "انستا باي" : "فودافون كاش"}</strong>، وبمجرد التأكيد ستُفتح هديتك إلى{" "}
            <strong>{data.gift.recipientName}</strong> تلقائياً.
          </p>

          <div className="mx-auto mt-5 max-w-xs overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-2">
            <img
              src={data.order.receiptUrl}
              alt="إيصال التحويل المرفوع"
              className="max-h-48 w-full rounded-xl object-contain"
            />
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={loadOrder}
              className="inline-flex min-h-[46px] items-center gap-1.5 rounded-full bg-[var(--surface-ink)] px-6 text-sm font-semibold text-white hover:opacity-90"
            >
              <RefreshCw className="h-4 w-4" />
              <span>تحديث حالة التفعيل</span>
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

  return (
    <main id="main-content" className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
            إتمام الدفع وتفعيل الهدية
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            قالب «{tpl.nameAr}» — هدية إلى <strong>{data.gift.recipientName}</strong>
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--accent-gold)]/50 bg-[#FDF8EC] px-4 py-2 text-center">
          <p className="text-[11px] font-medium text-[#7D5618]">المبلغ المطلوب</p>
          <p className="font-display text-2xl font-bold text-[var(--accent-primary)]">
            {data.amountEgp} {cfg.pricing.currencyAr}
          </p>
        </div>
      </div>

      {data.order?.status === "rejected" ? (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"
        >
          <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" />
          <div>
            <p className="font-bold">لم يتم قبول الإيصال السابق</p>
            <p className="mt-0.5 text-xs">
              {data.order.adminNote || "يرجى التأكد من وضوح صورة إيصال التحويل وإعادة الرفع."}
            </p>
          </div>
        </div>
      ) : null}

      {error ? (
        <div role="alert" className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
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
            1. اختر وسيلة التحويل ({data.amountEgp} ج.م)
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(
              [
                {
                  id: "instapay",
                  title: "انستا باي (InstaPay)",
                  subtitle: "تحويل فوري بدون رسوم إضافية",
                  value: instaAddr,
                },
                {
                  id: "vodafone_cash",
                  title: "فودافون كاش (Vodafone Cash)",
                  subtitle: "تحويل محفظة من أي موبايل",
                  value: vfNumber,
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
                  <span className="text-sm font-bold text-[var(--text-primary)]">{method.title}</span>
                  <span className="mt-0.5 text-xs text-[var(--text-secondary)]">{method.subtitle}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Transfer Account Details Box */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)]/55 p-4">
          <p className="text-xs font-semibold text-[var(--text-secondary)]">
            {provider === "instapay" ? "حساب / رقم انستا باي للتحويل:" : "رقم محفظة فودافون كاش للتحويل:"}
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
                {copiedKey === provider ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedKey === provider ? "تم النسخ" : "نسخ"}</span>
              </button>
            </div>
          ) : (
            <p className="mt-2 text-xs text-amber-800">
              لم يتم ضبط الرقم بعد من الإدارة — أضف{" "}
              <code dir="ltr">
                {provider === "instapay" ? "NEXT_PUBLIC_INSTAPAY_ADDRESS" : "NEXT_PUBLIC_VFCASH_NUMBER"}
              </code>{" "}
              في إعدادات Vercel.
            </p>
          )}
          <p className="mt-2.5 text-xs text-[var(--text-secondary)]">
            حوّل مبلغ <strong>{data.amountEgp} ج.م</strong> ثم التقط سكرين شوت واضحة لإيصال التحويل وارفعها بالأسفل.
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
          <span>بمجرد التأكد من الإيصال يتم فتح الرابط والـ QR Code الخاص بهديتك تلقائياً.</span>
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
