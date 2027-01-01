"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  KeyRound,
  Lock,
  LogOut,
  Plus,
  QrCode,
  Shield,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import { APP_CONFIG } from "@/lib/config";
import { getDefaultSiteSettings, type SiteSettings } from "@/lib/site-settings";
import { getTemplateById } from "@/lib/templates";
import { ConfirmModal } from "../ui/ConfirmModal";
import { QrModal } from "../ui/QrModal";

export interface DashboardGiftItem {
  id: string;
  templateId: string;
  publicToken: string;
  customSlug: string | null;
  status: string;
  senderName: string;
  recipientName: string;
  hasSecretWord: boolean;
  unlockAt: string | null;
  viewCount: number;
  createdAt: string;
}

interface DashboardClientProps {
  initialGifts: DashboardGiftItem[];
  userEmail: string;
  isAdmin: boolean;
  freePromoEligible: boolean;
  siteSettings?: SiteSettings;
  prepaidStatus?: {
    approvedCreditsCount: number;
    pendingAmountEgp: number | null;
    rejectedNote: string | null;
  };
}

export function DashboardClient({
  initialGifts,
  userEmail,
  isAdmin,
  freePromoEligible,
  siteSettings,
  prepaidStatus,
}: DashboardClientProps) {
  const cfg = siteSettings ?? getDefaultSiteSettings();
  const priceEgp = cfg.pricing.templatePriceEgp;
  const currencyAr = cfg.pricing.currencyAr;
  const maxActiveGifts = cfg.quotas.maxActiveGiftsPerUser;
  const router = useRouter();
  const [gifts, setGifts] = useState<DashboardGiftItem[]>(initialGifts);
  const [canUseFreePromo, setCanUseFreePromo] = useState(freePromoEligible);
  const [qrGift, setQrGift] = useState<DashboardGiftItem | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteGift, setConfirmDeleteGift] = useState<DashboardGiftItem | null>(null);

  const giftUrl = (g: DashboardGiftItem) => {
    const origin = typeof window !== "undefined" ? window.location.origin : APP_CONFIG.appUrl;
    return `${origin}/g/${g.customSlug || g.publicToken}`;
  };

  const handleCopy = async (g: DashboardGiftItem) => {
    try {
      await navigator.clipboard.writeText(giftUrl(g));
      setCopiedId(g.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleDelete = async (g: DashboardGiftItem) => {
    setDeletingId(g.id);
    try {
      const res = await fetch(`/api/gifts/${encodeURIComponent(g.id)}`, { method: "DELETE" });
      if (res.ok) {
        setGifts((prev) => prev.filter((item) => item.id !== g.id));
        if (!isAdmin && g.status !== "draft") {
          setCanUseFreePromo(false);
        }
      }
    } finally {
      setDeletingId(null);
      setConfirmDeleteGift(null);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/session", { method: "DELETE" });
    router.push("/");
    router.refresh();
  };

  return (
    <main id="main-content" className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)] sm:text-4xl">
            هداياي
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            <span dir="ltr">{userEmail}</span> ·{" "}
            {isAdmin
              ? `${gifts.length} هدية · صلاحية أدمن (بدون قيود)`
              : `${gifts.length}/${maxActiveGifts} هدايا`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin ? (
            <Link
              href="/admin"
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-white px-4 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
            >
              <Shield className="h-4 w-4 text-[var(--accent-primary)]" />
              <span>لوحة الإشراف</span>
            </Link>
          ) : null}
          <Link
            href="/create"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[var(--accent-primary)] px-5 text-sm font-bold text-white hover:bg-[var(--accent-primary-hover)]"
          >
            <Plus className="h-4 w-4" />
            <span>هدية جديدة</span>
          </Link>
          <Link
            href="/auth/reset-password"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-white px-3.5 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]"
          >
            <KeyRound className="h-4 w-4" />
            <span>كلمة السر</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-white px-4 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <LogOut className="h-4 w-4" />
            <span>خروج</span>
          </button>
        </div>
      </div>

      {prepaidStatus && prepaidStatus.approvedCreditsCount > 0 ? (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-emerald-200 bg-emerald-50/70 p-5">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold text-emerald-950">
                تم تأكيد تحويلك بنجاح! 🎉
              </p>
              <p className="mt-0.5 text-xs text-emerald-900">
                {prepaidStatus.approvedCreditsCount === 1
                  ? "لديك رصيد جاهز لتصميم ونشر هديتك الآن."
                  : `لديك رصيد جاهز لتصميم ${prepaidStatus.approvedCreditsCount} هدايا الآن.`}
              </p>
            </div>
          </div>
          <Link
            href="/create"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-emerald-700 px-5 text-xs font-bold text-white hover:bg-emerald-800"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>ابدأ تصميم هديتك الآن</span>
          </Link>
        </div>
      ) : prepaidStatus?.pendingAmountEgp !== null && prepaidStatus?.pendingAmountEgp !== undefined ? (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-amber-200 bg-amber-50/75 p-5">
          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 h-6 w-6 shrink-0 text-amber-800" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold text-amber-950">
                إيصال التحويل ({prepaidStatus.pendingAmountEgp} {currencyAr}) قيد المراجعة
              </p>
              <p className="mt-0.5 text-xs text-amber-900">
                بمجرد تأكيد الإدارة للتحويل سيُفتح لك استوديو تصميم الهدية تلقائياً.
              </p>
            </div>
          </div>
          <Link
            href="/checkout"
            className="inline-flex min-h-[42px] items-center rounded-full bg-amber-800 px-5 text-xs font-bold text-white hover:bg-amber-900"
          >
            متابعة حالة التأكيد
          </Link>
        </div>
      ) : prepaidStatus?.rejectedNote ? (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-rose-200 bg-rose-50/75 p-5">
          <div className="flex items-start gap-3">
            <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-rose-700" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold text-rose-950">لم يتم قبول إيصال التحويل السابق</p>
              <p className="mt-0.5 text-xs text-rose-900">{prepaidStatus.rejectedNote}</p>
            </div>
          </div>
          <Link
            href="/checkout"
            className="inline-flex min-h-[42px] items-center rounded-full bg-rose-700 px-5 text-xs font-bold text-white hover:bg-rose-800"
          >
            إعادة رفع الإيصال
          </Link>
        </div>
      ) : null}

      {gifts.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[var(--border-subtle)] bg-white px-6 py-16 text-center">
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            لم تصنع أي هدية بعد
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[var(--text-secondary)]">
            {canUseFreePromo
              ? "ابدأ بقالب جاهز وخصّصه برسالتك وصورك خلال دقيقتين — أول هدية مجاناً لفترة محدودة."
              : prepaidStatus && prepaidStatus.approvedCreditsCount > 0
                ? "تم تأكيد تحويلك! ابدأ الآن بتصميم وتخصيص هديتك خلال دقيقتين."
                : `ابدأ بخطوة سريعة (${priceEgp} ${currencyAr} للهدية عبر إنستاباي أو فودافون كاش) وبعد تأكيد التحويل يفتح لك استوديو التصميم فوراً.`}
          </p>
          <Link
            href="/create"
            className="mt-6 inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[var(--accent-primary)] px-7 text-sm font-bold text-white hover:bg-[var(--accent-primary-hover)]"
          >
            <Plus className="h-4 w-4" />
            <span>
              {prepaidStatus && prepaidStatus.approvedCreditsCount > 0
                ? "ابدأ تصميم هديتك"
                : "اصنع أول هدية"}
            </span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {gifts.map((g) => {
            const tpl = getTemplateById(g.templateId);
            return (
              <article
                key={g.id}
                className="flex flex-col overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-white shadow-2xs"
              >
                <div
                  className="relative flex items-center justify-between overflow-hidden px-5 py-5"
                  style={{ background: tpl.theme.gradientBackdrop, color: "#FFFFFF" }}
                >
                  <img
                    src={tpl.coverImage}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
                  />
                  <div
                    className="pointer-events-none absolute inset-0 bg-gradient-to-l from-black/70 via-black/45 to-black/55"
                    aria-hidden="true"
                  />
                  <div className="relative z-10">
                    <p className="text-[11px] opacity-90">{tpl.nameAr}</p>
                    <h2 className="font-display text-2xl font-bold">إلى {g.recipientName}</h2>
                  </div>
                  <span className="relative z-10 rounded-full bg-black/55 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                    {g.status === "active"
                      ? "منشورة"
                      : g.status === "pending_payment"
                        ? "بانتظار الدفع"
                        : g.status === "suspended"
                          ? "موقوفة"
                          : "مسودة"}
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)]">
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Eye className="h-3.5 w-3.5" />
                      {g.viewCount} مشاهدة
                    </span>
                    {g.hasSecretWord ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-muted)] px-2.5 py-0.5 font-medium text-[var(--text-primary)]">
                        <Lock className="h-3 w-3" />
                        محمية بكلمة سر
                      </span>
                    ) : null}
                    {g.customSlug ? (
                      <span className="rounded-full bg-[var(--surface-muted)] px-2.5 py-0.5 font-mono" dir="ltr">
                        /g/{g.customSlug}
                      </span>
                    ) : null}
                  </div>

                  {g.status === "pending_payment" ? (
                    <Link
                      href={`/checkout/${g.id}`}
                      className="inline-flex min-h-[42px] w-full items-center justify-center rounded-xl bg-[var(--accent-primary)] px-4 text-xs font-bold text-white hover:bg-[var(--accent-primary-hover)]"
                    >
                      استكمال التحويل / حالة الإيصال ({priceEgp} {currencyAr})
                    </Link>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopy(g)}
                        className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[var(--surface-ink)] px-3 text-xs font-semibold text-white hover:opacity-90"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>{copiedId === g.id ? "تم النسخ" : "نسخ الرابط"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setQrGift(g)}
                        className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        <span>QR / واتساب</span>
                      </button>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
                    <div className="flex items-center gap-3">
                      <Link
                        href={`/create?edit=${g.id}`}
                        className="inline-flex items-center gap-1 font-semibold text-[var(--text-primary)] hover:underline"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>تعديل</span>
                      </Link>
                      <Link
                        href={`/g/${g.customSlug || g.publicToken}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 font-semibold text-[var(--accent-primary)] hover:underline"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>فتح</span>
                      </Link>
                    </div>

                    <button
                      type="button"
                      disabled={deletingId === g.id}
                      onClick={() => setConfirmDeleteGift(g)}
                      className="inline-flex items-center gap-1 font-semibold text-rose-700 hover:underline disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>{deletingId === g.id ? "جاري الحذف…" : "حذف"}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <QrModal
        open={Boolean(qrGift)}
        onClose={() => setQrGift(null)}
        url={qrGift ? giftUrl(qrGift) : ""}
        title={qrGift ? `مشاركة هدية ${qrGift.recipientName}` : ""}
        recipientName={qrGift?.recipientName}
      />

      <ConfirmModal
        open={Boolean(confirmDeleteGift)}
        title="حذف الهدية نهائياً؟"
        highlight={confirmDeleteGift ? `هدية إلى ${confirmDeleteGift.recipientName}` : undefined}
        description={
          isAdmin
            ? "سيتم حذف الهدية وجميع الصور والتسجيلات الصوتية المرتبطة بها نهائياً ولا يمكن استرجاعها."
            : "سيتم حذف الهدية وجميع الصور والتسجيلات الصوتية نهائياً، ولن تسترد فرصة الهدية المجانية بعد الحذف."
        }
        confirmLabel="نعم، احذف الهدية"
        cancelLabel="إلغاء"
        tone="danger"
        loading={Boolean(confirmDeleteGift && deletingId === confirmDeleteGift.id)}
        onClose={() => setConfirmDeleteGift(null)}
        onConfirm={async () => {
          if (!confirmDeleteGift) return;
          await handleDelete(confirmDeleteGift);
        }}
      />
    </main>
  );
}
