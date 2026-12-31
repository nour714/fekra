"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, PauseCircle, Receipt, Search, Trash2, XCircle } from "lucide-react";

interface AdminOverview {
  totalGifts: number;
  activeGifts: number;
  suspendedGifts: number;
  totalViews: number;
  totalMediaBytes: number;
  pendingOrders: Array<{
    id: string;
    giftId: string;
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

export function AdminClient() {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [cleanupNotice, setCleanupNotice] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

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

  const load = async () => {
    const res = await fetch("/api/admin/overview", { cache: "no-store" });
    if (!res.ok) {
      setError("تعذّر تحميل بيانات الإشراف");
      return;
    }
    setData((await res.json()) as AdminOverview);
  };

  useEffect(() => {
    void load();
  }, []);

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
      if (res.ok) {
        if (payload.action === "cleanup_abandoned") {
          const json = (await res.json().catch(() => ({}))) as {
            cleanup?: {
              deletedPendingGifts: number;
              deletedOrphans: number;
              deletedStorageFiles: number;
            };
          };
          if (json.cleanup) {
            setCleanupNotice(
              `تم تنظيف ${json.cleanup.deletedPendingGifts} هدية غير مدفوعة مهجورة، و${json.cleanup.deletedOrphans} ملفاً يتيماً (${json.cleanup.deletedStorageFiles} ملفاً من التخزين).`
            );
          }
        }
        await load();
      }
    } finally {
      setBusyId(null);
    }
  };

  if (error) {
    return <p className="p-8 text-center text-sm text-rose-700">{error}</p>;
  }
  if (!data) {
    return <p className="p-8 text-center text-sm text-[var(--text-secondary)]">جاري التحميل…</p>;
  }

  const mediaMb = (data.totalMediaBytes / (1024 * 1024)).toFixed(2);

  return (
    <main id="main-content" className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
      <div>
        <h1 className="font-display text-3xl font-bold">لوحة الإشراف وتأكيد التحويلات</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          مراجعة إيصالات فودافون كاش وانستا باي وتفعيل الهدايا ومراقبة البلاغات.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "طلبات بانتظار التأكيد", value: data.pendingOrders.length },
          { label: "هدايا نشطة", value: data.activeGifts },
          { label: "إجمالي المشاهدات", value: data.totalViews },
          { label: "مساحة الوسائط", value: `${mediaMb} MB` },
        ].map((card) => (
          <div key={card.label} className="rounded-2xl border border-[var(--border-subtle)] bg-white p-4">
            <p className="text-xs text-[var(--text-secondary)]">{card.label}</p>
            <p className="tabular-nums mt-1 font-display text-2xl font-bold">{card.value}</p>
          </div>
        ))}
      </div>

      {/* Pending Payment Receipts */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-white p-6">
        <div className="mb-4 flex items-center gap-2">
          <Receipt className="h-5 w-5 text-[var(--accent-primary)]" />
          <h2 className="font-display text-2xl font-bold">
            طلبات التحويل قيد المراجعة ({data.pendingOrders.length})
          </h2>
        </div>

        {data.pendingOrders.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)]">لا توجد إيصالات بانتظار المراجعة حالياً.</p>
        ) : (
          <div className="space-y-4">
            {data.pendingOrders.map((o) => (
              <div
                key={o.id}
                className="flex flex-col gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-4">
                  <a
                    href={o.receiptUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-white"
                    title="اضغط لتكبير صورة الإيصال"
                  >
                    <img
                      src={o.receiptUrl}
                      alt="إيصال التحويل"
                      className="h-full w-full object-cover"
                    />
                  </a>
                  <div className="space-y-1 text-sm">
                    <p className="font-bold text-[var(--text-primary)]">
                      {o.senderName} → {o.recipientName}
                    </p>
                    <p className="text-xs font-semibold text-[var(--accent-primary)]">
                      {o.amountEgp} ج.م · {o.provider === "instapay" ? "انستا باي (InstaPay)" : "فودافون كاش"}
                    </p>
                    {o.senderRef ? (
                      <p className="text-xs text-[var(--text-secondary)]">
                        مرجع/رقم المحوّل: <span dir="ltr" className="font-mono">{o.senderRef}</span>
                      </p>
                    ) : null}
                    <p className="text-[11px] text-[var(--text-secondary)]" dir="ltr">
                      {new Date(o.createdAt).toLocaleString("ar-EG")}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busyId === o.id}
                    onClick={() => runAction({ action: "approve_order", orderId: o.id })}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>تأكيد وتفعيل الهدية</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === o.id}
                    onClick={() => {
                      const note = window.prompt("سبب الرفض (سيظهر للمستخدم لإعادة الرفع):", "الإيصال غير واضح أو المبلغ غير مطابق");
                      if (note !== null) {
                        void runAction({ action: "reject_order", orderId: o.id, adminNote: note });
                      }
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-4 text-xs font-bold text-rose-800 hover:bg-rose-100 disabled:opacity-50"
                  >
                    <XCircle className="h-4 w-4" />
                    <span>رفض</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-3xl border border-[var(--border-subtle)] bg-white p-6">
        <h2 className="mb-4 font-display text-2xl font-bold">
          البلاغات المفتوحة ({data.openReports.length})
        </h2>
        {data.openReports.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)]">لا توجد بلاغات مفتوحة حالياً.</p>
        ) : (
          <div className="space-y-3">
            {data.openReports.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] p-4 text-sm"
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
                    onClick={() => runAction({ action: "suspend_gift", giftId: r.giftId })}
                    className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900"
                  >
                    <PauseCircle className="h-3.5 w-3.5" />
                    إيقاف الهدية
                  </button>
                  <button
                    type="button"
                    onClick={() => runAction({ action: "delete_gift", giftId: r.giftId })}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    حذف
                  </button>
                  <button
                    type="button"
                    onClick={() => runAction({ action: "resolve_report", reportId: r.id })}
                    className="inline-flex items-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    إغلاق البلاغ
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-3xl border border-[var(--border-subtle)] bg-white p-6">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold">
              جميع الهدايا ({filteredGifts.length}
              {filteredGifts.length !== data.gifts.length ? ` من ${data.gifts.length}` : ""})
            </h2>
            {cleanupNotice ? (
              <p className="mt-1 text-xs font-medium text-emerald-700">{cleanupNotice}</p>
            ) : null}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <button
              type="button"
              disabled={busyId === "cleanup_abandoned"}
              onClick={() => {
                if (
                  window.confirm(
                    "سيتم حذف هدايا بانتظار الدفع (بدون إيصال) والملفات اليتيمة الأقدم من 6 ساعات نهائياً من قاعدة البيانات والتخزين. هل تريد المتابعة؟"
                  )
                ) {
                  void runAction({ action: "cleanup_abandoned" });
                }
              }}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3 text-xs font-bold text-rose-800 hover:bg-rose-100 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>
                {busyId === "cleanup_abandoned" ? "جاري التنظيف…" : "تنظيف المهجورة (+6 ساعات)"}
              </span>
            </button>
            <div className="relative">
              <Search
                className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث بالمرسل أو المستلم أو القالب…"
                aria-label="بحث في جميع الهدايا"
                className="min-h-[40px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] ps-9 pe-3 text-xs outline-none transition-colors focus:border-[var(--accent-primary)] sm:w-64"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="تصفية حسب الحالة"
              className="min-h-[40px] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 text-xs font-medium text-[var(--text-primary)] outline-none transition-colors focus:border-[var(--accent-primary)]"
            >
              <option value="all">كل الحالات ({data.gifts.length})</option>
              <option value="active">نشطة (active)</option>
              <option value="pending_payment">بانتظار الدفع (pending_payment)</option>
              <option value="suspended">موقوفة (suspended)</option>
              <option value="draft">مسودة (draft)</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                <th className="py-2 text-start">المرسل → المستلم</th>
                <th className="py-2 text-start">القالب</th>
                <th className="py-2 text-start">الحالة</th>
                <th className="py-2 text-start">المشاهدات</th>
                <th className="py-2 text-start">التاريخ</th>
                <th className="py-2 text-start">إجراء</th>
              </tr>
            </thead>
            <tbody>
              {filteredGifts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-[var(--text-secondary)]">
                    لا توجد هدايا مطابقة.
                  </td>
                </tr>
              ) : (
                filteredGifts.map((g) => (
                  <tr key={g.id} className="border-b border-[var(--border-subtle)]/60">
                    <td className="py-2.5 font-medium">
                      {g.senderName} → {g.recipientName}
                    </td>
                    <td className="py-2.5 text-xs text-[var(--text-secondary)]">{g.templateId}</td>
                    <td className="py-2.5 text-xs">{g.status}</td>
                    <td className="tabular-nums py-2.5 text-xs">{g.viewCount}</td>
                    <td className="whitespace-nowrap py-2.5 text-xs text-[var(--text-secondary)]" dir="ltr">
                      {new Date(g.createdAt).toLocaleDateString("ar-EG", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="py-2.5">
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          disabled={busyId === g.id}
                          onClick={() =>
                            runAction({
                              action: g.status === "suspended" ? "restore_gift" : "suspend_gift",
                              giftId: g.id,
                            })
                          }
                          className="text-xs font-semibold text-[var(--accent-primary)] hover:underline disabled:opacity-50"
                        >
                          {g.status === "suspended" ? "إعادة تفعيل" : "إيقاف"}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === g.id}
                          onClick={() => {
                            if (
                              window.confirm(
                                `حذف هدية "${g.senderName} → ${g.recipientName}" وجميع صورها وملفاتها نهائياً من التخزين؟`
                              )
                            ) {
                              void runAction({ action: "delete_gift", giftId: g.id });
                            }
                          }}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 hover:underline disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>حذف</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
