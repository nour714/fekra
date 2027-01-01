"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Eye,
  FileText,
  Gift,
  HardDrive,
  LayoutDashboard,
  Palette,
  PauseCircle,
  Receipt,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Settings2,
  ShieldAlert,
  Sparkles,
  Trash2,
  Users,
  Wrench,
  XCircle,
} from "lucide-react";
import {
  getDefaultSiteSettings,
  isEffectiveFreePromoActive,
  type SiteSettings,
} from "@/lib/site-settings";
import { TEMPLATES } from "@/lib/templates";
import {
  AdminContentTab,
  AdminPricingQuotasTab,
  AdminTemplatesTab,
} from "./AdminSettingsTabs";
import { ConfirmModal, type ConfirmModalTone } from "@/components/ui/ConfirmModal";

interface PendingConfirm {
  title: string;
  description: string;
  highlight?: string;
  confirmLabel: string;
  tone?: ConfirmModalTone;
  payload: {
    action: string;
    giftId?: string;
    reportId?: string;
    orderId?: string;
    adminNote?: string;
  };
}

interface AdminOverview {
  totalUsers: number;
  totalGifts: number;
  activeGifts: number;
  pendingPaymentGifts: number;
  suspendedGifts: number;
  totalViews: number;
  totalMediaBytes: number;
  pendingOrders: Array<{
    id: string;
    giftId: string | null;
    isPrepaid: boolean;
    payerEmail: string | null;
    buyerDisplayName: string | null;
    giftToken: string;
    senderName: string;
    recipientName: string;
    amountEgp: number;
    provider: "vodafone_cash" | "instapay";
    senderRef: string | null;
    receiptUrl: string;
    createdAt: string;
  }>;
  openReports: Array<{
    id: string;
    giftId: string;
    giftToken: string;
    senderName: string;
    reason: string;
    note: string | null;
    createdAt: string;
  }>;
  gifts: Array<{
    id: string;
    publicToken: string;
    templateId: string;
    status: string;
    senderName: string;
    recipientName: string;
    viewCount: number;
    createdAt: string;
  }>;
}

type AdminTab = "overview" | "orders" | "gifts" | "pricing" | "content" | "templates";

const PAGE_SIZE = 50;

const STATUS_BADGES: Record<string, { label: string; cls: string }> = {
  active: { label: "نشطة", cls: "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200" },
  pending_payment: { label: "بانتظار الدفع", cls: "bg-amber-50 text-amber-800 ring-1 ring-amber-200" },
  suspended: { label: "موقوفة", cls: "bg-rose-50 text-rose-800 ring-1 ring-rose-200" },
  draft: { label: "مسودة", cls: "bg-slate-100 text-slate-700 ring-1 ring-slate-200" },
};

export function AdminClient({ adminEmail }: { adminEmail: string }) {
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [data, setData] = useState<AdminOverview | null>(null);
  const [savedSettings, setSavedSettings] = useState<SiteSettings>(() => getDefaultSiteSettings());
  const [draftSettings, setDraftSettings] = useState<SiteSettings>(() => getDefaultSiteSettings());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);
  const [rejectingOrderId, setRejectingOrderId] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState("الإيصال غير واضح أو المبلغ غير مطابق");

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [page, setPage] = useState(1);

  const showToast = useCallback((type: "ok" | "err", text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 5000);
  }, []);

  const loadAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const [ovRes, setRes] = await Promise.all([
        fetch("/api/admin/overview", { cache: "no-store" }),
        fetch("/api/admin/settings", { cache: "no-store" }),
      ]);
      if (!ovRes.ok) {
        setError("تعذّر تحميل بيانات الإشراف");
        return;
      }
      const ovJson = (await ovRes.json()) as AdminOverview;
      setData(ovJson);

      if (setRes.ok) {
        const setJson = (await setRes.json()) as { settings: SiteSettings };
        setSavedSettings(setJson.settings);
        setDraftSettings(setJson.settings);
      }
      setError(null);
    } catch {
      setError("حدث خطأ أثناء الاتصال بالخادم");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadAll(false);
  }, [loadAll]);

  const settingsDirty = useMemo(
    () => JSON.stringify(savedSettings) !== JSON.stringify(draftSettings),
    [savedSettings, draftSettings]
  );

  const filteredGifts = useMemo(() => {
    if (!data) return [];
    const q = searchQuery.trim().toLowerCase();
    return data.gifts.filter((g) => {
      if (statusFilter !== "all" && g.status !== statusFilter) return false;
      if (!q) return true;
      return (
        g.senderName.toLowerCase().includes(q) ||
        g.recipientName.toLowerCase().includes(q) ||
        g.templateId.toLowerCase().includes(q) ||
        g.publicToken.toLowerCase().includes(q) ||
        g.status.toLowerCase().includes(q)
      );
    });
  }, [data, searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredGifts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedGifts = useMemo(
    () => filteredGifts.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredGifts, safePage]
  );

  const runAction = async (payload: {
    action: string;
    giftId?: string;
    reportId?: string;
    orderId?: string;
    adminNote?: string;
  }) => {
    const key = payload.orderId || payload.giftId || payload.reportId || payload.action;
    setBusyId(key);
    try {
      const res = await fetch("/api/admin/overview", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        showToast("err", j.error || "فشل تنفيذ الإجراء");
        return;
      }
      if (payload.action === "cleanup_abandoned" || payload.action === "cleanup_abandoned_now") {
        const json = (await res.json().catch(() => ({}))) as {
          cleanup?: {
            deletedPendingGifts: number;
            deletedRejectedPrepaidOrders?: number;
            deletedOrphans: number;
            deletedStorageFiles: number;
          };
        };
        if (json.cleanup) {
          const rejPrepaid = json.cleanup.deletedRejectedPrepaidOrders ?? 0;
          showToast(
            "ok",
            `تم تنظيف ${json.cleanup.deletedPendingGifts} هدية مهجورة${rejPrepaid > 0 ? ` و${rejPrepaid} طلباً مرفوضاً` : ""} و${json.cleanup.deletedOrphans} ملفاً يتيماً (${json.cleanup.deletedStorageFiles} ملفاً من التخزين).`
          );
        }
      } else if (payload.action === "approve_order") {
        showToast("ok", "تم تأكيد التحويل وفتح التصميم / تفعيل الهدية بنجاح.");
      } else if (payload.action === "reject_order") {
        setRejectingOrderId(null);
        showToast("ok", "تم رفض الإيصال وإرسال الملاحظة للمستخدم.");
      } else if (payload.action === "reject_and_delete_order") {
        setRejectingOrderId(null);
        showToast(
          "ok",
          "تم رفض الطلب الوهمي وحذف الطلب وملفاته نهائياً من قاعدة البيانات والتخزين."
        );
      } else if (payload.action === "delete_gift") {
        showToast("ok", "تم حذف الهدية وملفاتها نهائياً من التخزين.");
      }
      await loadAll(true);
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveSettings = async () => {
    setSavingSettings(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings: draftSettings }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        settings?: SiteSettings;
      };
      if (!res.ok || !json.settings) {
        showToast("err", json.error || "فشل حفظ إعدادات الموقع");
        return;
      }
      setSavedSettings(json.settings);
      setDraftSettings(json.settings);
      showToast("ok", "تم حفظ ونشر إعدادات الموقع بنجاح — التغييرات ظاهرة للزوار الآن.");
    } catch {
      showToast("err", "تعذّر الاتصال بالخادم أثناء الحفظ");
    } finally {
      setSavingSettings(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#F8F5F0] text-sm text-[var(--text-secondary)]">
        جاري تحميل لوحة التحكم…
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-3 bg-[#F8F5F0] p-6 text-center">
        <p className="text-sm font-semibold text-rose-700">{error || "تعذّر تحميل البيانات"}</p>
        <button
          type="button"
          onClick={() => void loadAll(true)}
          className="rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-xs font-bold text-white"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  const mediaMb = (data.totalMediaBytes / (1024 * 1024)).toFixed(1);
  const activeTemplatesCount = TEMPLATES.filter(
    (t) => draftSettings.templates.overrides[t.id]?.isActive !== false
  ).length;
  const promoLive = isEffectiveFreePromoActive(savedSettings);
  const cleanupHours = savedSettings.quotas.abandonedPendingCleanupHours;

  const navItems: Array<{
    id: AdminTab;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
    badgeTone?: "amber" | "rose" | "neutral";
  }> = [
    { id: "overview", label: "نظرة عامة", icon: LayoutDashboard },
    {
      id: "orders",
      label: "طلبات التحويل",
      icon: Receipt,
      badge: data.pendingOrders.length || undefined,
      badgeTone: "amber",
    },
    {
      id: "gifts",
      label: "الهدايا والبلاغات",
      icon: Gift,
      badge: data.openReports.length || undefined,
      badgeTone: "rose",
    },
    { id: "pricing", label: "الأسعار والدفع والحدود", icon: Settings2 },
    { id: "content", label: "محتوى الموقع والصيانة", icon: FileText },
    { id: "templates", label: "إدارة القوالب", icon: Palette },
  ];

  const tabMeta: Record<AdminTab, { title: string; subtitle: string }> = {
    overview: {
      title: "نظرة عامة على المنصة",
      subtitle: "متابعة حية للإقبال، التخزين، وحالة إعدادات الموقع.",
    },
    orders: {
      title: "طلبات التحويل قيد المراجعة",
      subtitle: "مراجعة إيصالات فودافون كاش وإنستاباي وفتح التصميم أو تفعيل الهدايا فوراً.",
    },
    gifts: {
      title: "إشراف الهدايا والبلاغات",
      subtitle: "بحث وتصفية وإيقاف أو حذف الهدايا المخالفة والمهجورة (بدون تعديل محتوى العملاء).",
    },
    pricing: {
      title: "الأسعار، وسائل الدفع، وحدود المنصة",
      subtitle: "تحكّم كامل في سعر القالب والعرض المجاني وأرقام التحويل وحدود الرفع.",
    },
    content: {
      title: "محتوى الموقع، البانرات، ووضع الصيانة",
      subtitle: "عدّل نصوص الصفحة الرئيسية والفوتر والشرائط الترويجية والإعلانات مباشرةً.",
    },
    templates: {
      title: "إدارة القوالب المعروضة",
      subtitle: "أظهر أو أخفِ أي قالب، عدّل اسمه ووصفه، ورتّب ظهوره في المعرض.",
    },
  };

  return (
    <div className="min-h-[100dvh] bg-[#F7F3EE] text-[var(--text-primary)]">
      <div className="mx-auto flex max-w-[1520px] flex-col lg:flex-row">
        {/* RTL Right Sidebar (Laptop fixed sidebar / Mobile sticky top header + pill nav) */}
        <aside className="sticky top-0 z-30 flex shrink-0 flex-col justify-between bg-[#1D0B13] text-[#FDF6F0] shadow-md lg:h-[100dvh] lg:w-[272px] lg:shadow-none">
          <div className="px-3.5 pb-2.5 pt-3 lg:p-5">
            <div className="flex items-center justify-between gap-2 pb-2.5 lg:border-b lg:border-white/10 lg:pb-5">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)] text-white shadow-md lg:h-10 lg:w-10 lg:rounded-2xl">
                  <Sparkles className="h-4 w-4 lg:h-5 lg:w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-display text-base font-bold leading-tight text-white lg:text-lg">
                    {savedSettings.content.brandNameAr} · الإدارة
                  </p>
                  <p className="truncate text-[11px] text-white/60" dir="ltr">
                    {adminEmail}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5 lg:hidden">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold ${
                    savedSettings.content.maintenanceEnabled
                      ? "bg-amber-400/20 text-amber-200"
                      : "bg-emerald-400/20 text-emerald-200"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      savedSettings.content.maintenanceEnabled ? "bg-amber-400" : "bg-emerald-400"
                    }`}
                  />
                  {savedSettings.content.maintenanceEnabled ? "صيانة" : "مباشر"}
                </span>
                <Link
                  href="/"
                  target="_blank"
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-xl bg-white/10 px-2.5 text-[11px] font-semibold text-white/90 hover:bg-white/15"
                >
                  <span>الموقع</span>
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
            </div>

            {/* Navigation */}
            <nav
              aria-label="أقسام لوحة المشرف"
              className="no-scrollbar mt-1 flex snap-x gap-1.5 overflow-x-auto pb-0.5 lg:mt-5 lg:flex-col lg:overflow-visible"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`flex min-h-[38px] shrink-0 snap-start items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-all lg:min-h-[42px] lg:w-full lg:gap-2.5 lg:rounded-2xl lg:px-3.5 lg:py-2.5 lg:text-sm ${
                      active
                        ? "bg-white text-[#1D0B13] shadow-sm"
                        : "bg-white/5 text-white/80 hover:bg-white/10 hover:text-white lg:bg-transparent lg:text-white/75"
                    }`}
                  >
                    <span className="flex items-center gap-2 whitespace-nowrap lg:gap-2.5">
                      <Icon className="h-3.5 w-3.5 shrink-0 lg:h-4 lg:w-4" />
                      <span>{item.label}</span>
                    </span>
                    {item.badge ? (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums lg:px-2 ${
                          item.badgeTone === "rose"
                            ? "bg-rose-500 text-white"
                            : "bg-amber-400 text-[#1D0B13]"
                        }`}
                      >
                        {item.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="hidden space-y-2 border-t border-white/10 p-5 lg:block">
            <div className="rounded-2xl bg-white/5 p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-white/65">حالة الموقع</span>
                <span
                  className={`inline-flex items-center gap-1 font-bold ${
                    savedSettings.content.maintenanceEnabled
                      ? "text-amber-300"
                      : "text-emerald-300"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      savedSettings.content.maintenanceEnabled ? "bg-amber-400" : "bg-emerald-400"
                    }`}
                  />
                  {savedSettings.content.maintenanceEnabled ? "وضع الصيانة" : "يعمل للزوار"}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-white/65">
                <span>السعر الحالي</span>
                <span className="font-bold tabular-nums text-white">
                  {savedSettings.pricing.templatePriceEgp} {savedSettings.pricing.currencyAr}
                </span>
              </div>
            </div>

            <Link
              href="/"
              target="_blank"
              className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl bg-white/10 text-xs font-semibold text-white transition-colors hover:bg-white/15"
            >
              <span>فتح الموقع الحي</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </aside>

        {/* Main Workspace */}
        <main id="main-content" className="min-w-0 flex-1 px-3.5 py-5 pb-36 sm:px-6 sm:py-6 lg:px-10 lg:py-8 lg:pb-28">
          {/* Top Bar */}
          <header className="mb-5 flex flex-col gap-3 border-b border-[var(--border-subtle)] pb-4 sm:mb-7 sm:flex-row sm:items-center sm:justify-between sm:pb-5">
            <div>
              <h1 className="font-display text-xl font-bold text-[var(--text-primary)] sm:text-2xl lg:text-3xl">
                {tabMeta[activeTab].title}
              </h1>
              <p className="mt-1 text-xs text-[var(--text-secondary)] sm:text-sm">
                {tabMeta[activeTab].subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {settingsDirty ? (
                <button
                  type="button"
                  disabled={savingSettings}
                  onClick={() => void handleSaveSettings()}
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 text-xs font-bold text-white shadow-sm hover:bg-[var(--accent-primary-hover)] disabled:opacity-60 sm:flex-none"
                >
                  <Save className="h-4 w-4" />
                  <span>{savingSettings ? "جاري الحفظ…" : "حفظ ونشر الإعدادات"}</span>
                </button>
              ) : null}

              <button
                type="button"
                disabled={refreshing}
                onClick={() => void loadAll(true)}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-white px-4 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-muted)] disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
                <span>تحديث</span>
              </button>
            </div>
          </header>

          {/* Toast Feedback */}
          {toast ? (
            <div
              role="status"
              className={`mb-6 flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-semibold sm:text-sm ${
                toast.type === "ok"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-rose-200 bg-rose-50 text-rose-900"
              }`}
            >
              <span>{toast.text}</span>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="text-xs opacity-70 hover:opacity-100"
              >
                إغلاق
              </button>
            </div>
          ) : null}

          {/* TAB 1: OVERVIEW */}
          {activeTab === "overview" ? (
            <div className="space-y-5 sm:space-y-6">
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-6">
                {[
                  {
                    label: "المستخدمون",
                    value: data.totalUsers.toLocaleString("en-US"),
                    icon: Users,
                    tone: "bg-indigo-50 text-indigo-700",
                  },
                  {
                    label: "هدايا نشطة",
                    value: data.activeGifts.toLocaleString("en-US"),
                    icon: Gift,
                    tone: "bg-emerald-50 text-emerald-700",
                  },
                  {
                    label: "بانتظار الدفع",
                    value: data.pendingPaymentGifts.toLocaleString("en-US"),
                    icon: AlertTriangle,
                    tone: "bg-amber-50 text-amber-700",
                  },
                  {
                    label: "إجمالي المشاهدات",
                    value: data.totalViews.toLocaleString("en-US"),
                    icon: Eye,
                    tone: "bg-rose-50 text-[#8E1F3F]",
                  },
                  {
                    label: "سجل الوسائط",
                    value: `${mediaMb} MB`,
                    icon: HardDrive,
                    tone: "bg-sky-50 text-sky-700",
                  },
                  {
                    label: "طلبات للمراجعة",
                    value: data.pendingOrders.length.toLocaleString("en-US"),
                    icon: Receipt,
                    tone: "bg-purple-50 text-purple-700",
                  },
                ].map((kpi) => {
                  const Icon = kpi.icon;
                  return (
                    <div
                      key={kpi.label}
                      className="rounded-2xl border border-[var(--border-subtle)] bg-white p-3.5 shadow-2xs sm:rounded-3xl sm:p-5"
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="truncate text-[11px] font-medium text-[var(--text-secondary)] sm:text-xs">
                          {kpi.label}
                        </span>
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg sm:h-8 sm:w-8 sm:rounded-xl ${kpi.tone}`}
                        >
                          <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        </span>
                      </div>
                      <p className="mt-2 font-display text-xl font-bold tabular-nums text-[var(--text-primary)] sm:mt-3 sm:text-2xl">
                        {kpi.value}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                {/* Live Site Config Summary */}
                <section className="rounded-3xl border border-[var(--border-subtle)] bg-white p-6 shadow-2xs xl:col-span-7">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="font-display text-xl font-bold">ملخص إعدادات الموقع الحالية</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab("pricing")}
                      className="text-xs font-bold text-[var(--accent-primary)] hover:underline"
                    >
                      تعديل الإعدادات ←
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl bg-[var(--surface-canvas)] p-4">
                      <p className="text-[11px] text-[var(--text-secondary)]">السعر والعرض المجاني</p>
                      <p className="mt-1 text-sm font-bold">
                        {savedSettings.pricing.templatePriceEgp} {savedSettings.pricing.currencyAr}{" "}
                        ·{" "}
                        <span className={promoLive ? "text-emerald-700" : "text-slate-600"}>
                          {promoLive
                            ? `أول ${savedSettings.pricing.freePromoGiftsPerUser} مجاناً`
                            : "العرض متوقف"}
                        </span>
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[var(--surface-canvas)] p-4">
                      <p className="text-[11px] text-[var(--text-secondary)]">القوالب المفعّلة</p>
                      <p className="mt-1 text-sm font-bold tabular-nums">
                        {activeTemplatesCount} من {TEMPLATES.length} قوالب ظاهرة
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[var(--surface-canvas)] p-4">
                      <p className="text-[11px] text-[var(--text-secondary)]">حدود الرفع لكل هدية</p>
                      <p className="mt-1 text-sm font-bold tabular-nums">
                        {savedSettings.quotas.maxPhotosPerGift} صور ·{" "}
                        {savedSettings.quotas.maxVoiceDurationSec} ثانية صوت
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[var(--surface-canvas)] p-4">
                      <p className="text-[11px] text-[var(--text-secondary)]">حذف المهجورة تلقائياً</p>
                      <p className="mt-1 text-sm font-bold tabular-nums">
                        بعد {cleanupHours} ساعات بدون دفع
                      </p>
                    </div>
                  </div>
                </section>

                {/* Quick Admin Actions */}
                <section className="rounded-3xl border border-[var(--border-subtle)] bg-white p-6 shadow-2xs xl:col-span-5">
                  <h2 className="mb-4 font-display text-xl font-bold">إجراءات سريعة</h2>
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      disabled={busyId === "cleanup_abandoned"}
                      onClick={() =>
                        setPendingConfirm({
                          title: "تنظيف الهدايا المهجورة والملفات اليتيمة؟",
                          highlight: `الأقدم من ${cleanupHours} ساعات بدون دفع أو بإيصال مرفوض`,
                          description:
                            "سيتم حذف هذه الهدايا وجميع صورها وملفاتها نهائياً من قاعدة البيانات والتخزين لتوفير المساحة. لا يمكن التراجع عن هذا الإجراء.",
                          confirmLabel: "نعم، ابدأ التنظيف",
                          tone: "warning",
                          payload: { action: "cleanup_abandoned" },
                        })
                      }
                      className="flex min-h-[46px] w-full items-center justify-between rounded-2xl border border-rose-200 bg-rose-50/70 px-4 text-xs font-bold text-rose-900 hover:bg-rose-100 disabled:opacity-50"
                    >
                      <span className="flex items-center gap-2">
                        <Trash2 className="h-4 w-4" />
                        <span>
                          {busyId === "cleanup_abandoned"
                            ? "جاري تنظيف التخزين…"
                            : `تنظيف المهجورة (+${cleanupHours} ساعات) الآن`}
                        </span>
                      </span>
                      <span className="tabular-nums rounded-full bg-white px-2.5 py-0.5 text-[11px]">
                        {data.pendingPaymentGifts} بانتظار الدفع
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={busyId === "cleanup_abandoned_now" || data.pendingPaymentGifts === 0}
                      onClick={() =>
                        setPendingConfirm({
                          title: "تنظيف فوري لجميع هدايا «بانتظار الدفع»؟",
                          highlight: `${data.pendingPaymentGifts} هدية بانتظار الدفع + الملفات اليتيمة (+15د)`,
                          description:
                            "سيتم حذف جميع هدايا «بانتظار الدفع» التي ليس لها إيصال قيد المراجعة فوراً (بدون انتظار مهلة الساعات) مع جميع صورها وملفاتها، بالإضافة للملفات اليتيمة الأقدم من 15 دقيقة، نهائياً من قاعدة البيانات والتخزين.",
                          confirmLabel: "نعم، نظّف الكل الآن",
                          tone: "danger",
                          payload: { action: "cleanup_abandoned_now" },
                        })
                      }
                      className="flex min-h-[46px] w-full items-center justify-between rounded-2xl bg-rose-700 px-4 text-xs font-bold text-white shadow-2xs hover:bg-rose-800 disabled:opacity-50"
                    >
                      <span className="flex items-center gap-2">
                        <Trash2 className="h-4 w-4" />
                        <span>
                          {busyId === "cleanup_abandoned_now"
                            ? "جاري التنظيف الفوري…"
                            : "تنظيف فوري لكل «بانتظار الدفع» الآن"}
                        </span>
                      </span>
                      <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px]">
                        بدون انتظار
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab("content")}
                      className="flex min-h-[46px] w-full items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-4 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
                    >
                      <span className="flex items-center gap-2">
                        <Wrench className="h-4 w-4 text-[var(--accent-primary)]" />
                        <span>تعديل نصوص الرئيسية أو وضع الصيانة</span>
                      </span>
                      <span className="text-[11px] text-[var(--text-secondary)]">فتح ←</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab("templates")}
                      className="flex min-h-[46px] w-full items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-4 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
                    >
                      <span className="flex items-center gap-2">
                        <Palette className="h-4 w-4 text-[var(--accent-primary)]" />
                        <span>إخفاء/إظهار أو تعديل القوالب</span>
                      </span>
                      <span className="text-[11px] text-[var(--text-secondary)]">فتح ←</span>
                    </button>
                  </div>
                </section>
              </div>
            </div>
          ) : null}

          {/* TAB 2: ORDERS */}
          {activeTab === "orders" ? (
            <section className="rounded-3xl border border-[var(--border-subtle)] bg-white p-6 shadow-2xs">
              {data.pendingOrders.length === 0 ? (
                <div className="py-12 text-center">
                  <Receipt className="mx-auto mb-3 h-10 w-10 text-[var(--text-secondary)]/40" />
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    لا توجد إيصالات بانتظار المراجعة حالياً
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    ستظهر هنا فوراً أي تحويلات فودافون كاش أو إنستاباي يرفعها العملاء.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                  {data.pendingOrders.map((o) => (
                    <div
                      key={o.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-5"
                    >
                      <div className="flex items-start gap-4">
                        <a
                          href={o.receiptUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block h-28 w-28 shrink-0 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-white shadow-2xs"
                          title="اضغط لتكبير صورة الإيصال"
                        >
                          <img
                            src={o.receiptUrl}
                            alt="إيصال التحويل"
                            className="h-full w-full object-cover"
                          />
                        </a>
                        <div className="min-w-0 flex-1 space-y-1.5 text-sm">
                          {o.isPrepaid ? (
                            <div className="space-y-1">
                              <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800 ring-1 ring-indigo-200">
                                دفع مسبق (قبل التصميم)
                              </span>
                              <p className="truncate font-bold text-[var(--text-primary)]" dir="ltr">
                                {o.payerEmail || o.buyerDisplayName || "مستخدم"}
                              </p>
                            </div>
                          ) : (
                            <p className="font-bold text-[var(--text-primary)]">
                              {o.senderName} ← {o.recipientName}
                            </p>
                          )}
                          <p className="text-xs font-bold text-[var(--accent-primary)]">
                            {o.amountEgp} {savedSettings.pricing.currencyAr} ·{" "}
                            {o.provider === "instapay" ? "إنستاباي (InstaPay)" : "فودافون كاش"}
                          </p>
                          {o.senderRef ? (
                            <p className="text-xs text-[var(--text-secondary)]">
                              رقم/مرجع المحوّل:{" "}
                              <span dir="ltr" className="font-mono font-semibold text-[var(--text-primary)]">
                                {o.senderRef}
                              </span>
                            </p>
                          ) : null}
                          <p className="text-[11px] text-[var(--text-secondary)]">
                            {new Date(o.createdAt).toLocaleString("ar-EG")}
                          </p>
                        </div>
                      </div>

                      {rejectingOrderId === o.id ? (
                        <div className="space-y-2 rounded-xl border border-rose-200 bg-white p-3">
                          <label className="block text-[11px] font-semibold text-rose-900">
                            سبب الرفض (يظهر للعميل لإعادة رفع الإيصال):
                            <input
                              type="text"
                              value={rejectNote}
                              onChange={(e) => setRejectNote(e.target.value)}
                              className="mt-1 min-h-[38px] w-full rounded-lg border border-rose-200 px-3 text-xs outline-none focus:border-rose-500"
                            />
                          </label>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={busyId === o.id}
                              onClick={() =>
                                void runAction({
                                  action: "reject_order",
                                  orderId: o.id,
                                  adminNote: rejectNote,
                                })
                              }
                              className="rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-800 disabled:opacity-50"
                            >
                              تأكيد الرفض
                            </button>
                            <button
                              type="button"
                              onClick={() => setRejectingOrderId(null)}
                              className="rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold"
                            >
                              إلغاء
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={busyId === o.id}
                            onClick={() => void runAction({ action: "approve_order", orderId: o.id })}
                            className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            <span>
                              {o.isPrepaid ? "تأكيد التحويل وفتح التصميم" : "تأكيد وتفعيل الهدية"}
                            </span>
                          </button>
                          <button
                            type="button"
                            disabled={busyId === o.id}
                            onClick={() => setRejectingOrderId(o.id)}
                            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 text-xs font-bold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                          >
                            <XCircle className="h-4 w-4" />
                            <span>رفض (إعادة رفع)</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyId === o.id}
                            onClick={() =>
                              setPendingConfirm({
                                title: o.isPrepaid
                                  ? "رفض الطلب وحذف الإيصال نهائياً؟"
                                  : "رفض الطلب وحذف الهدية نهائياً؟",
                                highlight: o.isPrepaid
                                  ? o.payerEmail || o.buyerDisplayName || "طلب دفع مسبق"
                                  : `${o.senderName} ← ${o.recipientName}`,
                                description: o.isPrepaid
                                  ? "سيتم رفض هذا الطلب الوهمي وحذفه مع صورة الإيصال نهائياً من قاعدة البيانات والتخزين."
                                  : "سيتم رفض هذا الطلب الوهمي وحذف الهدية مع جميع صورها وملفاتها وصورة الإيصال نهائياً من قاعدة البيانات والتخزين.",
                                confirmLabel: "رفض وحذف نهائي",
                                tone: "danger",
                                payload: {
                                  action: "reject_and_delete_order",
                                  orderId: o.id,
                                },
                              })
                            }
                            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-rose-700 px-3.5 text-xs font-bold text-white hover:bg-rose-800 disabled:opacity-50"
                          >
                            <Trash2 className="h-4 w-4" />
                            <span>رفض وحذف نهائي</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          ) : null}

          {/* TAB 3: GIFTS & REPORTS (MODERATION ONLY) */}
          {activeTab === "gifts" ? (
            <div className="space-y-6">
              {data.openReports.length > 0 ? (
                <section className="rounded-3xl border border-rose-200 bg-rose-50/40 p-6">
                  <div className="mb-4 flex items-center gap-2">
                    <ShieldAlert className="h-5 w-5 text-rose-700" />
                    <h2 className="font-display text-xl font-bold text-rose-950">
                      البلاغات المفتوحة ({data.openReports.length})
                    </h2>
                  </div>
                  <div className="space-y-3">
                    {data.openReports.map((r) => (
                      <div
                        key={r.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-white p-4 text-sm"
                      >
                        <div>
                          <p className="font-semibold">
                            سبب: {r.reason} — من {r.senderName}
                          </p>
                          {r.note ? <p className="text-xs text-[var(--text-secondary)]">{r.note}</p> : null}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => void runAction({ action: "suspend_gift", giftId: r.giftId })}
                            className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900"
                          >
                            <PauseCircle className="h-3.5 w-3.5" />
                            إيقاف الهدية
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingConfirm({
                                title: "حذف الهدية المُبلّغ عنها نهائياً؟",
                                highlight: `بلاغ: ${r.reason} — من ${r.senderName}`,
                                description:
                                  "سيتم حذف هذه الهدية وجميع صورها وملفاتها نهائياً من قاعدة البيانات والتخزين ولا يمكن استرجاعها.",
                                confirmLabel: "نعم، احذف نهائياً",
                                tone: "danger",
                                payload: { action: "delete_gift", giftId: r.giftId },
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-xl border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            حذف
                          </button>
                          <button
                            type="button"
                            onClick={() => void runAction({ action: "resolve_report", reportId: r.id })}
                            className="inline-flex items-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            إغلاق البلاغ
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}

              <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-4 shadow-2xs sm:rounded-3xl sm:p-6">
                <div className="mb-4 space-y-3 sm:mb-5">
                  {/* Row 1: Filter pills + Search */}
                  <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
                      {[
                        { id: "all", label: `الكل (${data.gifts.length})` },
                        { id: "active", label: `نشطة (${data.activeGifts})` },
                        { id: "pending_payment", label: `بانتظار الدفع (${data.pendingPaymentGifts})` },
                        { id: "suspended", label: `موقوفة (${data.suspendedGifts})` },
                      ].map((pill) => (
                        <button
                          key={pill.id}
                          type="button"
                          onClick={() => {
                            setStatusFilter(pill.id);
                            setPage(1);
                          }}
                          className={`shrink-0 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
                            statusFilter === pill.id
                              ? "bg-[#1D0B13] text-white"
                              : "bg-[var(--surface-canvas)] text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]"
                          }`}
                        >
                          {pill.label}
                        </button>
                      ))}
                    </div>

                    <div className="relative w-full lg:w-72 lg:shrink-0">
                      <Search
                        className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          setPage(1);
                        }}
                        placeholder="بحث بالمرسل أو المستلم أو القالب…"
                        aria-label="بحث في جميع الهدايا"
                        className="min-h-[42px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] ps-9 pe-3 text-xs outline-none focus:border-[var(--accent-primary)] focus:bg-white lg:min-h-[40px]"
                      />
                    </div>
                  </div>

                  {/* Row 2: Result count + Single-line Cleanup Actions */}
                  <div className="flex flex-col gap-2 border-t border-[var(--border-subtle)]/70 pt-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-[var(--text-secondary)]">
                      عرض{" "}
                      <strong className="tabular-nums text-[var(--text-primary)]">
                        {paginatedGifts.length}
                      </strong>{" "}
                      من أصل{" "}
                      <strong className="tabular-nums text-[var(--text-primary)]">
                        {filteredGifts.length.toLocaleString("en-US")}
                      </strong>{" "}
                      هدية
                    </p>

                    <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                      <button
                        type="button"
                        disabled={busyId === "cleanup_abandoned"}
                        onClick={() =>
                          setPendingConfirm({
                            title: "تنظيف الهدايا المهجورة والملفات اليتيمة؟",
                            highlight: `الأقدم من ${cleanupHours} ساعات بدون دفع أو بإيصال مرفوض`,
                            description:
                              "سيتم حذف هذه الهدايا وجميع صورها وملفاتها نهائياً من قاعدة البيانات والتخزين لتوفير المساحة. لا يمكن التراجع عن هذا الإجراء.",
                            confirmLabel: "نعم، ابدأ التنظيف",
                            tone: "warning",
                            payload: { action: "cleanup_abandoned" },
                          })
                        }
                        className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-rose-300 bg-rose-50 px-3.5 text-xs font-bold text-rose-800 hover:bg-rose-100 disabled:opacity-50 sm:min-h-[38px]"
                      >
                        <Trash2 className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          {busyId === "cleanup_abandoned"
                            ? "جاري التنظيف…"
                            : `تنظيف المهجورة (+${cleanupHours}س)`}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={busyId === "cleanup_abandoned_now" || data.pendingPaymentGifts === 0}
                        onClick={() =>
                          setPendingConfirm({
                            title: "تنظيف فوري لجميع هدايا «بانتظار الدفع»؟",
                            highlight: `${data.pendingPaymentGifts} هدية بانتظار الدفع + الملفات اليتيمة (+15د)`,
                            description:
                              "سيتم حذف جميع هدايا «بانتظار الدفع» التي ليس لها إيصال قيد المراجعة فوراً (بدون انتظار مهلة الساعات) مع جميع صورها وملفاتها، بالإضافة للملفات اليتيمة الأقدم من 15 دقيقة، نهائياً من قاعدة البيانات والتخزين.",
                            confirmLabel: "نعم، نظّف الكل الآن",
                            tone: "danger",
                            payload: { action: "cleanup_abandoned_now" },
                          })
                        }
                        className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-rose-700 px-3.5 text-xs font-bold text-white hover:bg-rose-800 disabled:opacity-50 sm:min-h-[38px]"
                      >
                        <Trash2 className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          {busyId === "cleanup_abandoned_now" ? "جاري التنظيف…" : "تنظيف الكل فوراً"}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Mobile Stacked Cards (No horizontal table squeeze on phones) */}
                <div className="space-y-3 md:hidden">
                  {paginatedGifts.length === 0 ? (
                    <p className="py-8 text-center text-xs text-[var(--text-secondary)]">
                      لا توجد هدايا مطابقة لخيارات البحث.
                    </p>
                  ) : (
                    paginatedGifts.map((g) => {
                      const badge = STATUS_BADGES[g.status] || {
                        label: g.status,
                        cls: "bg-slate-100 text-slate-700",
                      };
                      return (
                        <div
                          key={g.id}
                          className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)]/70 p-3.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="min-w-0 flex-1 text-sm font-bold text-[var(--text-primary)]">
                              {g.senderName} ← {g.recipientName}
                            </p>
                            <span
                              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badge.cls}`}
                            >
                              {badge.label}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--text-secondary)]">
                            <span className="font-mono">{g.templateId}</span>
                            <span>·</span>
                            <span className="tabular-nums font-semibold text-[var(--text-primary)]">
                              {g.viewCount} مشاهدة
                            </span>
                            <span>·</span>
                            <span>
                              {new Date(g.createdAt).toLocaleDateString("ar-EG", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2 pt-0.5">
                            <button
                              type="button"
                              disabled={busyId === g.id}
                              onClick={() =>
                                void runAction({
                                  action: g.status === "suspended" ? "restore_gift" : "suspend_gift",
                                  giftId: g.id,
                                })
                              }
                              className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white text-xs font-bold text-[var(--accent-primary)] hover:bg-[var(--surface-muted)] disabled:opacity-50"
                            >
                              {g.status === "suspended" ? "إعادة تفعيل" : "إيقاف"}
                            </button>
                            <button
                              type="button"
                              disabled={busyId === g.id}
                              onClick={() =>
                                setPendingConfirm({
                                  title: "حذف الهدية نهائياً؟",
                                  highlight: `${g.senderName} ← ${g.recipientName}`,
                                  description:
                                    "سيتم حذف هذه الهدية وجميع صورها وملفاتها نهائياً من قاعدة البيانات والتخزين ولا يمكن استرجاعها.",
                                  confirmLabel: "نعم، احذف نهائياً",
                                  tone: "danger",
                                  payload: { action: "delete_gift", giftId: g.id },
                                })
                              }
                              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>حذف نهائي</span>
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Desktop/Tablet Full Table */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full border-collapse text-start text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                        <th className="py-3 pe-4 ps-1 text-start font-semibold whitespace-nowrap">
                          المرسل ← المستلم
                        </th>
                        <th className="px-4 py-3 text-start font-semibold whitespace-nowrap">القالب</th>
                        <th className="px-4 py-3 text-start font-semibold whitespace-nowrap">الحالة</th>
                        <th className="px-4 py-3 text-start font-semibold whitespace-nowrap">المشاهدات</th>
                        <th className="px-4 py-3 text-start font-semibold whitespace-nowrap">التاريخ</th>
                        <th className="py-3 pe-1 ps-4 text-start font-semibold whitespace-nowrap">
                          إجراء إشرافي
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedGifts.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-10 text-center text-xs text-[var(--text-secondary)]">
                            لا توجد هدايا مطابقة لخيارات البحث.
                          </td>
                        </tr>
                      ) : (
                        paginatedGifts.map((g) => {
                          const badge = STATUS_BADGES[g.status] || {
                            label: g.status,
                            cls: "bg-slate-100 text-slate-700",
                          };
                          return (
                            <tr
                              key={g.id}
                              className="border-b border-[var(--border-subtle)]/60 transition-colors hover:bg-[var(--surface-canvas)]/70"
                            >
                              <td className="py-3.5 pe-4 ps-1 font-semibold text-[var(--text-primary)]">
                                {g.senderName} ← {g.recipientName}
                              </td>
                              <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-[var(--text-secondary)]">
                                {g.templateId}
                              </td>
                              <td className="whitespace-nowrap px-4 py-3.5">
                                <span
                                  className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badge.cls}`}
                                >
                                  {badge.label}
                                </span>
                              </td>
                              <td className="tabular-nums whitespace-nowrap px-4 py-3.5 text-xs font-semibold">
                                {g.viewCount}
                              </td>
                              <td className="whitespace-nowrap px-4 py-3.5 text-xs text-[var(--text-secondary)]">
                                {new Date(g.createdAt).toLocaleDateString("ar-EG", {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                })}
                              </td>
                              <td className="whitespace-nowrap py-3.5 pe-1 ps-4">
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={busyId === g.id}
                                    onClick={() =>
                                      void runAction({
                                        action:
                                          g.status === "suspended" ? "restore_gift" : "suspend_gift",
                                        giftId: g.id,
                                      })
                                    }
                                    className="rounded-lg border border-[var(--border-subtle)] bg-white px-2.5 py-1 text-xs font-semibold text-[var(--accent-primary)] transition-colors hover:border-[var(--accent-primary)]/40 hover:bg-[var(--surface-muted)] disabled:opacity-50"
                                  >
                                    {g.status === "suspended" ? "إعادة تفعيل" : "إيقاف"}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busyId === g.id}
                                    onClick={() =>
                                      setPendingConfirm({
                                        title: "حذف الهدية نهائياً؟",
                                        highlight: `${g.senderName} ← ${g.recipientName}`,
                                        description:
                                          "سيتم حذف هذه الهدية وجميع صورها وملفاتها نهائياً من قاعدة البيانات والتخزين ولا يمكن استرجاعها.",
                                        confirmLabel: "نعم، احذف نهائياً",
                                        tone: "danger",
                                        payload: { action: "delete_gift", giftId: g.id },
                                      })
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50/70 px-2.5 py-1 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-50"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    <span>حذف</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {totalPages > 1 ? (
                  <div className="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-4 text-xs">
                    <span className="text-[var(--text-secondary)]">
                      صفحة <strong className="tabular-nums">{safePage}</strong> من{" "}
                      <strong className="tabular-nums">{totalPages}</strong> ({filteredGifts.length}{" "}
                      هدية)
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={safePage <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        className="rounded-xl border border-[var(--border-subtle)] px-3.5 py-1.5 font-semibold hover:bg-[var(--surface-canvas)] disabled:opacity-40"
                      >
                        السابق
                      </button>
                      <button
                        type="button"
                        disabled={safePage >= totalPages}
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        className="rounded-xl border border-[var(--border-subtle)] px-3.5 py-1.5 font-semibold hover:bg-[var(--surface-canvas)] disabled:opacity-40"
                      >
                        التالي
                      </button>
                    </div>
                  </div>
                ) : null}
              </section>
            </div>
          ) : null}

          {/* TAB 4: PRICING, PAYMENT & QUOTAS */}
          {activeTab === "pricing" ? (
            <AdminPricingQuotasTab settings={draftSettings} onChange={setDraftSettings} />
          ) : null}

          {/* TAB 5: SITE CONTENT & MAINTENANCE */}
          {activeTab === "content" ? (
            <AdminContentTab settings={draftSettings} onChange={setDraftSettings} />
          ) : null}

          {/* TAB 6: TEMPLATES MANAGER */}
          {activeTab === "templates" ? (
            <AdminTemplatesTab settings={draftSettings} onChange={setDraftSettings} />
          ) : null}
        </main>
      </div>

      {/* Floating Unsaved Settings Save Bar */}
      {settingsDirty ? (
        <div className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-3xl rounded-2xl border border-[#8E1F3F]/30 bg-[#1D0B13] px-4 py-3 text-white shadow-2xl sm:inset-x-4 sm:bottom-4 sm:px-5 sm:py-3.5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs sm:text-sm">
              <p className="font-bold">لديك تعديلات غير محفوظة على إعدادات الموقع</p>
              <p className="text-[11px] text-white/70">
                اضغط حفظ لنشر التغييرات فوراً للزوار.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
              <button
                type="button"
                disabled={savingSettings}
                onClick={() => setDraftSettings(savedSettings)}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-white/10 px-3.5 text-xs font-semibold text-white hover:bg-white/20 disabled:opacity-50 sm:min-h-[38px]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>تراجع</span>
              </button>
              <button
                type="button"
                disabled={savingSettings}
                onClick={() => void handleSaveSettings()}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 text-xs font-bold text-[#0A1F14] hover:bg-emerald-400 disabled:opacity-60 sm:min-h-[38px]"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{savingSettings ? "جاري الحفظ…" : "حفظ ونشر فوراً"}</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}
      <ConfirmModal
        open={Boolean(pendingConfirm)}
        title={pendingConfirm?.title ?? ""}
        description={pendingConfirm?.description ?? ""}
        highlight={pendingConfirm?.highlight}
        confirmLabel={pendingConfirm?.confirmLabel}
        tone={pendingConfirm?.tone ?? "danger"}
        loading={Boolean(
          pendingConfirm &&
            busyId ===
              (pendingConfirm.payload.orderId ||
                pendingConfirm.payload.giftId ||
                pendingConfirm.payload.reportId ||
                pendingConfirm.payload.action)
        )}
        onClose={() => setPendingConfirm(null)}
        onConfirm={async () => {
          if (!pendingConfirm) return;
          await runAction(pendingConfirm.payload);
          setPendingConfirm(null);
        }}
      />
    </div>
  );
}
