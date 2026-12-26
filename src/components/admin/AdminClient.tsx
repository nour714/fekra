"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, PauseCircle, Trash2 } from "lucide-react";

interface AdminOverview {
  totalGifts: number;
  activeGifts: number;
  suspendedGifts: number;
  totalViews: number;
  totalMediaBytes: number;
  openReports: Array<{
    id: string;
    giftId: string;
    giftToken: string;
    senderName: string;
    reason: string;
    note: string | null;
    createdAt: string;
  }>;
  recentGifts: Array<{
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

  const runAction = async (payload: { action: string; giftId?: string; reportId?: string }) => {
    const res = await fetch("/api/admin/overview", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) await load();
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
        <h1 className="font-display text-3xl font-bold">لوحة الإشراف</h1>
        <p className="text-sm text-[var(--text-secondary)]">مراقبة الاستخدام المجاني ومراجعة البلاغات.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "إجمالي الهدايا", value: data.totalGifts },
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
        <h2 className="mb-4 font-display text-2xl font-bold">أحدث الهدايا</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                <th className="py-2 text-start">المرسل → المستلم</th>
                <th className="py-2 text-start">القالب</th>
                <th className="py-2 text-start">الحالة</th>
                <th className="py-2 text-start">المشاهدات</th>
                <th className="py-2 text-start">إجراء</th>
              </tr>
            </thead>
            <tbody>
              {data.recentGifts.map((g) => (
                <tr key={g.id} className="border-b border-[var(--border-subtle)]/60">
                  <td className="py-2.5 font-medium">
                    {g.senderName} → {g.recipientName}
                  </td>
                  <td className="py-2.5 text-xs text-[var(--text-secondary)]">{g.templateId}</td>
                  <td className="py-2.5 text-xs">{g.status}</td>
                  <td className="tabular-nums py-2.5 text-xs">{g.viewCount}</td>
                  <td className="py-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        runAction({
                          action: g.status === "suspended" ? "restore_gift" : "suspend_gift",
                          giftId: g.id,
                        })
                      }
                      className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                    >
                      {g.status === "suspended" ? "إعادة تفعيل" : "إيقاف"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
