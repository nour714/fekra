"use client";

import { ExternalLink, Eye, EyeOff, Megaphone, Sparkles, Wrench } from "lucide-react";
import { CustomSelect } from "@/components/ui/CustomSelect";
import {
  isEffectiveFreePromoActive,
  type SiteSettings,
  type TemplateOverride,
} from "@/lib/site-settings";
import { TEMPLATES } from "@/lib/templates";

interface SettingsTabProps {
  settings: SiteSettings;
  onChange: (updater: (prev: SiteSettings) => SiteSettings) => void;
}

function toDatetimeLocalValue(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
}

export function AdminPricingQuotasTab({ settings, onChange }: SettingsTabProps) {
  const promoLive = isEffectiveFreePromoActive(settings);

  const updatePricing = <K extends keyof SiteSettings["pricing"]>(
    key: K,
    val: SiteSettings["pricing"][K]
  ) => {
    onChange((prev) => ({
      ...prev,
      pricing: { ...prev.pricing, [key]: val },
    }));
  };

  const updateQuotas = <K extends keyof SiteSettings["quotas"]>(
    key: K,
    val: SiteSettings["quotas"][K]
  ) => {
    onChange((prev) => ({
      ...prev,
      quotas: { ...prev.quotas, [key]: val },
    }));
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Right Column: Pricing + Payment Methods */}
      <div className="space-y-6 xl:col-span-7">
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-4 shadow-2xs sm:rounded-3xl sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 sm:mb-5 sm:gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                التسعير والعرض المجاني
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                يُطبّق فوراً على الصفحة الرئيسية، استوديو التصميم، وصفحة الدفع.
              </p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                promoLive
                  ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {promoLive ? "العرض المجاني نشط الآن" : "العرض المجاني متوقف"}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-[var(--text-primary)]">
              سعر القالب (0 = مجاني بالكامل)
              <input
                type="number"
                min={0}
                max={5000}
                value={settings.pricing.templatePriceEgp}
                onChange={(e) =>
                  updatePricing("templatePriceEgp", Math.max(0, Number(e.target.value) || 0))
                }
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 text-sm font-semibold tabular-nums outline-none focus:border-[var(--accent-primary)] focus:bg-white"
              />
            </label>

            <label className="block text-xs font-semibold text-[var(--text-primary)]">
              العملة المعروضة
              <input
                type="text"
                maxLength={16}
                value={settings.pricing.currencyAr}
                onChange={(e) => updatePricing("currencyAr", e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 text-sm outline-none focus:border-[var(--accent-primary)] focus:bg-white"
              />
            </label>

            <label className="block text-xs font-semibold text-[var(--text-primary)]">
              عدد الهدايا المجانية لكل حساب
              <input
                type="number"
                min={0}
                max={10}
                value={settings.pricing.freePromoGiftsPerUser}
                onChange={(e) =>
                  updatePricing("freePromoGiftsPerUser", Math.max(0, Number(e.target.value) || 0))
                }
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 text-sm font-semibold tabular-nums outline-none focus:border-[var(--accent-primary)] focus:bg-white"
              />
            </label>

            <label className="block text-xs font-semibold text-[var(--text-primary)]">
              موعد انتهاء العرض المجاني
              <input
                type="datetime-local"
                dir="ltr"
                value={toDatetimeLocalValue(settings.pricing.freePromoEndsAt)}
                onChange={(e) => {
                  if (!e.target.value) return;
                  const iso = new Date(e.target.value).toISOString();
                  updatePricing("freePromoEndsAt", iso);
                }}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 text-sm tabular-nums outline-none focus:border-[var(--accent-primary)] focus:bg-white"
              />
            </label>
          </div>

          <label className="mt-4 flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                تفعيل عرض الهدايا المجانية
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                عند الإيقاف تصبح كل الهدايا الجديدة بنظام الدفع أولاً (السعر ← تسجيل الدخول ← رفع
                الإيصال ← تأكيد الإدارة ← التصميم).
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.pricing.promoEnabled}
              onChange={(e) => updatePricing("promoEnabled", e.target.checked)}
              className="h-5 w-5 accent-[var(--accent-primary)]"
            />
          </label>
        </section>

        <section className="rounded-3xl border border-[var(--border-subtle)] bg-white p-6 shadow-2xs">
          <div className="mb-5">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              حسابات الدفع والتواصل
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              تظهر مباشرةً للعميل في صفحة الدفع `/checkout` لنسخها والتحويل عليها.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-[var(--text-primary)]">
              رقم محفظة فودافون كاش
              <input
                type="text"
                dir="ltr"
                maxLength={40}
                placeholder="010xxxxxxxx"
                value={settings.pricing.vodafoneCashNumber}
                onChange={(e) => updatePricing("vodafoneCashNumber", e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 font-mono text-sm outline-none focus:border-[var(--accent-primary)] focus:bg-white"
              />
            </label>

            <label className="block text-xs font-semibold text-[var(--text-primary)]">
              عنوان / رقم إنستاباي (InstaPay)
              <input
                type="text"
                dir="ltr"
                maxLength={100}
                placeholder="username@instapay أو رقم الموبايل"
                value={settings.pricing.instaPayAddress}
                onChange={(e) => updatePricing("instaPayAddress", e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 font-mono text-sm outline-none focus:border-[var(--accent-primary)] focus:bg-white"
              />
            </label>

            <label className="block text-xs font-semibold text-[var(--text-primary)] sm:col-span-2">
              رقم واتساب الدعم (اختياري)
              <input
                type="text"
                dir="ltr"
                maxLength={40}
                placeholder="2010xxxxxxxx"
                value={settings.pricing.supportWhatsapp}
                onChange={(e) => updatePricing("supportWhatsapp", e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 font-mono text-sm outline-none focus:border-[var(--accent-primary)] focus:bg-white"
              />
            </label>
          </div>
        </section>
      </div>

      {/* Left Column: Quotas & Storage Rules */}
      <div className="space-y-6 xl:col-span-5">
        <section className="rounded-3xl border border-[var(--border-subtle)] bg-white p-6 shadow-2xs">
          <div className="mb-5">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              حدود المنصة والتخزين (Quotas)
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              تحكّم في استهلاك المساحة والرفع بدون تعديل الكود.
            </p>
          </div>

          <div className="space-y-4">
            <label className="block text-xs font-semibold text-[var(--text-primary)]">
              الحد الأقصى للصور في الهدية الواحدة (1 – 20)
              <input
                type="number"
                min={1}
                max={20}
                value={settings.quotas.maxPhotosPerGift}
                onChange={(e) =>
                  updateQuotas("maxPhotosPerGift", Math.min(20, Math.max(1, Number(e.target.value) || 1)))
                }
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 text-sm font-semibold tabular-nums outline-none focus:border-[var(--accent-primary)] focus:bg-white"
              />
            </label>

            <label className="block text-xs font-semibold text-[var(--text-primary)]">
              أقصى مدة للتسجيل الصوتي بالثواني (15 – 180)
              <input
                type="number"
                min={15}
                max={180}
                value={settings.quotas.maxVoiceDurationSec}
                onChange={(e) =>
                  updateQuotas(
                    "maxVoiceDurationSec",
                    Math.min(180, Math.max(15, Number(e.target.value) || 15))
                  )
                }
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 text-sm font-semibold tabular-nums outline-none focus:border-[var(--accent-primary)] focus:bg-white"
              />
            </label>

            <label className="block text-xs font-semibold text-[var(--text-primary)]">
              الحد الأقصى للهدايا النشطة لكل مستخدم (1 – 50)
              <input
                type="number"
                min={1}
                max={50}
                value={settings.quotas.maxActiveGiftsPerUser}
                onChange={(e) =>
                  updateQuotas(
                    "maxActiveGiftsPerUser",
                    Math.min(50, Math.max(1, Number(e.target.value) || 1))
                  )
                }
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 text-sm font-semibold tabular-nums outline-none focus:border-[var(--accent-primary)] focus:bg-white"
              />
            </label>

            <label className="block text-xs font-semibold text-[var(--text-primary)]">
              حد الرفع اليومي لكل حساب (ملف/يوم — 5 إلى 200)
              <input
                type="number"
                min={5}
                max={200}
                value={settings.quotas.maxUploadsPerUserPerDay}
                onChange={(e) =>
                  updateQuotas(
                    "maxUploadsPerUserPerDay",
                    Math.min(200, Math.max(5, Number(e.target.value) || 5))
                  )
                }
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 text-sm font-semibold tabular-nums outline-none focus:border-[var(--accent-primary)] focus:bg-white"
              />
            </label>

            <label className="block text-xs font-semibold text-[var(--text-primary)]">
              مهلة حذف الهدايا غير المدفوعة واليتيمة (بالساعات — 1 إلى 168)
              <input
                type="number"
                min={1}
                max={168}
                value={settings.quotas.abandonedPendingCleanupHours}
                onChange={(e) =>
                  updateQuotas(
                    "abandonedPendingCleanupHours",
                    Math.min(168, Math.max(1, Number(e.target.value) || 1))
                  )
                }
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 text-sm font-semibold tabular-nums outline-none focus:border-[var(--accent-primary)] focus:bg-white"
              />
            </label>
          </div>
        </section>
      </div>
    </div>
  );
}

export function AdminContentTab({ settings, onChange }: SettingsTabProps) {
  const updateContent = <K extends keyof SiteSettings["content"]>(
    key: K,
    val: SiteSettings["content"][K]
  ) => {
    onChange((prev) => ({
      ...prev,
      content: { ...prev.content, [key]: val },
    }));
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Right 7 cols: Form Controls */}
      <div className="space-y-6 xl:col-span-7">
        <section className="rounded-3xl border border-[var(--border-subtle)] bg-white p-6 shadow-2xs">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
            نصوص الصفحة الرئيسية (Hero) والفوتر
          </h2>
          <p className="mb-5 text-xs text-[var(--text-secondary)]">
            عدّل العناوين والأزرار والوصف مباشرةً بدون إعادة نشر الموقع.
          </p>

          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block text-xs font-semibold">
                اسم المنصة (عربي)
                <input
                  type="text"
                  maxLength={40}
                  value={settings.content.brandNameAr}
                  onChange={(e) => updateContent("brandNameAr", e.target.value)}
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 text-sm outline-none focus:border-[var(--accent-primary)] focus:bg-white"
                />
              </label>

              <label className="block text-xs font-semibold">
                اسم المنصة (إنجليزي)
                <input
                  type="text"
                  dir="ltr"
                  maxLength={40}
                  value={settings.content.brandNameEn}
                  onChange={(e) => updateContent("brandNameEn", e.target.value)}
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 text-sm outline-none focus:border-[var(--accent-primary)] focus:bg-white"
                />
              </label>
            </div>

            <label className="block text-xs font-semibold">
              الشارة العلوية فوق العنوان (اتركها فارغة لاستخدام نص العرض التلقائي)
              <input
                type="text"
                maxLength={160}
                placeholder="مثلاً: عرض رأس السنة 2027 — أول هدية مجاناً"
                value={settings.content.heroBadgeCustomText}
                onChange={(e) => updateContent("heroBadgeCustomText", e.target.value)}
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 text-sm outline-none focus:border-[var(--accent-primary)] focus:bg-white"
              />
            </label>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block text-xs font-semibold">
                العنوان الرئيسي — السطر الأول
                <input
                  type="text"
                  maxLength={120}
                  value={settings.content.heroTitleLine1}
                  onChange={(e) => updateContent("heroTitleLine1", e.target.value)}
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 text-sm outline-none focus:border-[var(--accent-primary)] focus:bg-white"
                />
              </label>

              <label className="block text-xs font-semibold">
                العنوان الرئيسي — السطر الثاني (المميّز)
                <input
                  type="text"
                  maxLength={160}
                  value={settings.content.heroTitleLine2}
                  onChange={(e) => updateContent("heroTitleLine2", e.target.value)}
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 text-sm outline-none focus:border-[var(--accent-primary)] focus:bg-white"
                />
              </label>
            </div>

            <label className="block text-xs font-semibold">
              الوصف تحت العنوان الرئيسي
              <textarea
                rows={3}
                maxLength={400}
                value={settings.content.heroSubtitle}
                onChange={(e) => updateContent("heroSubtitle", e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3.5 text-sm leading-relaxed outline-none focus:border-[var(--accent-primary)] focus:bg-white"
              />
            </label>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block text-xs font-semibold">
                نص الزر الأساسي (CTA)
                <input
                  type="text"
                  maxLength={60}
                  value={settings.content.heroPrimaryCta}
                  onChange={(e) => updateContent("heroPrimaryCta", e.target.value)}
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 text-sm outline-none focus:border-[var(--accent-primary)] focus:bg-white"
                />
              </label>

              <label className="block text-xs font-semibold">
                نص الزر الثانوي (الديمو)
                <input
                  type="text"
                  maxLength={60}
                  value={settings.content.heroSecondaryCta}
                  onChange={(e) => updateContent("heroSecondaryCta", e.target.value)}
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 text-sm outline-none focus:border-[var(--accent-primary)] focus:bg-white"
                />
              </label>
            </div>

            <label className="block text-xs font-semibold">
              وصف الفوتر (أسفل الموقع)
              <input
                type="text"
                maxLength={200}
                value={settings.content.footerTagline}
                onChange={(e) => updateContent("footerTagline", e.target.value)}
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 text-sm outline-none focus:border-[var(--accent-primary)] focus:bg-white"
              />
            </label>
          </div>
        </section>

        <section className="rounded-3xl border border-[var(--border-subtle)] bg-white p-6 shadow-2xs">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
            الشريط الترويجي، الإعلانات، ووضع الصيانة
          </h2>
          <p className="mb-5 text-xs text-[var(--text-secondary)]">
            تحكّم في الشرائط العلوية وإغلاق إنشاء الهدايا مؤقتاً وقت الصيانة.
          </p>

          <div className="space-y-4">
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-4 py-3">
              <div>
                <p className="text-sm font-semibold">إظهار الشريط الترويجي الداكن أعلى الرئيسية</p>
                <p className="text-xs text-[var(--text-secondary)]">
                  يعرض العداد التنازلي للعرض المجاني أو نصاً مخصصاً.
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.content.promoBannerVisible}
                onChange={(e) => updateContent("promoBannerVisible", e.target.checked)}
                className="h-5 w-5 accent-[var(--accent-primary)]"
              />
            </label>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block text-xs font-semibold">
                كلمة بداية الشريط (Badge)
                <input
                  type="text"
                  maxLength={80}
                  value={settings.content.promoBannerBadge}
                  onChange={(e) => updateContent("promoBannerBadge", e.target.value)}
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 text-sm outline-none focus:border-[var(--accent-primary)] focus:bg-white"
                />
              </label>

              <label className="block text-xs font-semibold">
                نص مخصص للشريط (اختياري — اتركه فارغاً للنص التلقائي)
                <input
                  type="text"
                  maxLength={240}
                  placeholder="اتركه فارغاً ليظهر نص العرض والسعر تلقائياً"
                  value={settings.content.promoBannerCustomText}
                  onChange={(e) => updateContent("promoBannerCustomText", e.target.value)}
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 text-sm outline-none focus:border-[var(--accent-primary)] focus:bg-white"
                />
              </label>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 space-y-3">
              <label className="flex cursor-pointer items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Megaphone className="h-4 w-4 text-amber-700" />
                  <span className="text-sm font-bold text-amber-950">تفعيل شريط تنبيه/إعلان عام أعلى الموقع</span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.content.announcementEnabled}
                  onChange={(e) => updateContent("announcementEnabled", e.target.checked)}
                  className="h-5 w-5 accent-amber-700"
                />
              </label>
              <input
                type="text"
                maxLength={260}
                placeholder="مثلاً: كل سنة وأنتم طيبين! مبروك لكل من أرسل هديته في 2027 🎉"
                value={settings.content.announcementText}
                onChange={(e) => updateContent("announcementText", e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-amber-200 bg-white px-3.5 text-sm outline-none focus:border-amber-500"
              />
            </div>

            <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-4 space-y-3">
              <label className="flex cursor-pointer items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Wrench className="h-4 w-4 text-rose-700" />
                  <div>
                    <p className="text-sm font-bold text-rose-950">تفعيل وضع الصيانة (إيقاف إنشاء الهدايا مؤقتاً)</p>
                    <p className="text-[11px] text-rose-900/80">
                      الهدايا المرسلة بالفعل (`/g/...`) ولوحة المشرف تظل تعمل بشكل طبيعي 100%.
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.content.maintenanceEnabled}
                  onChange={(e) => updateContent("maintenanceEnabled", e.target.checked)}
                  className="h-5 w-5 accent-rose-700"
                />
              </label>
              <textarea
                rows={2}
                maxLength={320}
                value={settings.content.maintenanceMessage}
                onChange={(e) => updateContent("maintenanceMessage", e.target.value)}
                className="w-full rounded-xl border border-rose-200 bg-white p-3 text-sm outline-none focus:border-rose-500"
              />
            </div>
          </div>
        </section>
      </div>

      {/* Left 5 cols: Live Sticky Preview Card */}
      <div className="xl:col-span-5">
        <div className="sticky top-6 space-y-4">
          <div className="overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-white shadow-sm">
            <div className="border-b border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-5 py-3 text-xs font-bold text-[var(--text-secondary)]">
              معاينة حيّة للشكل على الموقع
            </div>

            {settings.content.announcementEnabled && settings.content.announcementText ? (
              <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-semibold text-amber-950">
                {settings.content.announcementText}
              </div>
            ) : null}

            {settings.content.promoBannerVisible ? (
              <div className="bg-[#240B14] px-4 py-2 text-center text-[11px] text-[#FDF6F0]">
                <span className="font-semibold text-[#F0CB84]">
                  {settings.content.promoBannerBadge}{" "}
                </span>
                <span>
                  {settings.content.promoBannerCustomText ||
                    `كل القوالب مجانية لأول ${settings.pricing.freePromoGiftsPerUser} هدية بدل ${settings.pricing.templatePriceEgp} ${settings.pricing.currencyAr}`}
                </span>
              </div>
            ) : null}

            <div className="space-y-4 bg-[var(--surface-canvas)] p-6">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-gold)]/40 bg-white px-3 py-1 text-[11px] font-semibold text-[var(--accent-gold-text)]">
                <Sparkles className="h-3 w-3" />
                <span>
                  {settings.content.heroBadgeCustomText ||
                    `عرض محدود: أول هدية مجاناً بدل ${settings.pricing.templatePriceEgp} ${settings.pricing.currencyAr}`}
                </span>
              </div>

              <h3 className="font-display text-2xl font-bold leading-snug text-[var(--text-primary)]">
                {settings.content.heroTitleLine1}
                <span className="mt-1 block text-[var(--accent-primary)]">
                  {settings.content.heroTitleLine2}
                </span>
              </h3>

              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {settings.content.heroSubtitle}
              </p>

              <div className="flex flex-wrap gap-2 pt-1">
                <span className="rounded-full bg-[var(--accent-primary)] px-4 py-2 text-xs font-bold text-white">
                  {settings.content.heroPrimaryCta}
                </span>
                <span className="rounded-full border border-[var(--border-subtle)] bg-white px-4 py-2 text-xs font-semibold text-[var(--text-primary)]">
                  {settings.content.heroSecondaryCta}
                </span>
              </div>

              <div className="border-t border-[var(--border-subtle)] pt-3 text-[11px] text-[var(--text-secondary)]">
                الفوتر: {settings.content.footerTagline}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminTemplatesTab({ settings, onChange }: SettingsTabProps) {
  const updateOverride = (templateId: string, patch: Partial<TemplateOverride>) => {
    onChange((prev) => {
      const current = prev.templates.overrides[templateId];
      if (!current) return prev;
      return {
        ...prev,
        templates: {
          ...prev.templates,
          overrides: {
            ...prev.templates.overrides,
            [templateId]: { ...current, ...patch },
          },
        },
      };
    });
  };

  const orderedTemplates = [...TEMPLATES].sort((a, b) => {
    const orderA = settings.templates.overrides[a.id]?.sortOrder ?? a.sortOrder;
    const orderB = settings.templates.overrides[b.id]?.sortOrder ?? b.sortOrder;
    return orderA - orderB;
  });

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 rounded-3xl border border-[var(--border-subtle)] bg-white p-6 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
            القالب الافتراضي للموقع
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            يُفتح تلقائياً عند دخول `/create` بدون قالب محدد، ويُربط بزر الديمو في الصفحة الرئيسية.
          </p>
        </div>
        <CustomSelect
          value={settings.templates.defaultTemplateId}
          onChange={(val) =>
            onChange((prev) => ({
              ...prev,
              templates: { ...prev.templates, defaultTemplateId: val },
            }))
          }
          options={orderedTemplates.map((tpl) => {
            const ov = settings.templates.overrides[tpl.id];
            return {
              value: tpl.id,
              label: ov?.nameAr || tpl.nameAr,
              description: tpl.categoryLabelAr,
            };
          })}
          className="w-full sm:w-[300px]"
        />
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {orderedTemplates.map((tpl) => {
          const ov = settings.templates.overrides[tpl.id] || {
            isActive: true,
            nameAr: tpl.nameAr,
            taglineAr: tpl.taglineAr,
            descriptionAr: tpl.descriptionAr,
            sortOrder: tpl.sortOrder,
          };

          return (
            <div
              key={tpl.id}
              className={`rounded-2xl border bg-white p-4 shadow-2xs transition-opacity sm:rounded-3xl sm:p-5 ${
                ov.isActive
                  ? "border-[var(--border-subtle)]"
                  : "border-dashed border-slate-300 opacity-75"
              }`}
            >
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
                <div
                  className="aspect-[16/9] w-full shrink-0 overflow-hidden rounded-2xl border border-[var(--border-subtle)] sm:aspect-auto sm:h-20 sm:w-28"
                  style={{ background: tpl.theme.gradientBackdrop }}
                >
                  <img
                    src={tpl.coverImage}
                    alt={tpl.coverAltAr}
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-[var(--surface-muted)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                      {tpl.categoryLabelAr} · <span className="font-mono">{tpl.id}</span>
                    </span>
                    <a
                      href={`/demo/${tpl.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                    >
                      <span>معاينة</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => updateOverride(tpl.id, { isActive: !ov.isActive })}
                      className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-colors ${
                        ov.isActive
                          ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-100"
                          : "bg-slate-100 text-slate-600 ring-1 ring-slate-200 hover:bg-slate-200"
                      }`}
                    >
                      {ov.isActive ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      <span>{ov.isActive ? "ظاهر للمستخدمين" : "مخفي من المعرض"}</span>
                    </button>

                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                      <span>الترتيب:</span>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={ov.sortOrder}
                        onChange={(e) =>
                          updateOverride(tpl.id, { sortOrder: Math.max(0, Number(e.target.value) || 0) })
                        }
                        className="w-16 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-2 py-1 text-center text-xs font-bold tabular-nums text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                    اسم القالب
                    <input
                      type="text"
                      maxLength={80}
                      value={ov.nameAr}
                      onChange={(e) => updateOverride(tpl.id, { nameAr: e.target.value })}
                      className="mt-1 min-h-[38px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 text-sm font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)] focus:bg-white"
                    />
                  </label>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                    الشعار المختصر (Tagline)
                    <input
                      type="text"
                      maxLength={160}
                      value={ov.taglineAr}
                      onChange={(e) => updateOverride(tpl.id, { taglineAr: e.target.value })}
                      className="mt-1 min-h-[38px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)] focus:bg-white"
                    />
                  </label>
                </div>

                <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                  وصف القالب في المعرض
                  <textarea
                    rows={2}
                    maxLength={400}
                    value={ov.descriptionAr}
                    onChange={(e) => updateOverride(tpl.id, { descriptionAr: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-2.5 text-xs leading-relaxed text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)] focus:bg-white"
                  />
                </label>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
