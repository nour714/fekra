import type { Metadata } from "next";
import { SiteFooter } from "@/components/ui/SiteFooter";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { APP_CONFIG } from "@/lib/config";

export const metadata: Metadata = {
  title: "الشروط والأحكام",
  description: `شروط وأحكام استخدام منصة ${APP_CONFIG.brandNameAr} لصناعة الهدايا الرقمية التفاعلية.`,
  alternates: { canonical: `${APP_CONFIG.appUrl}/terms` },
};

export default function TermsPage() {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--surface-canvas)]">
      <SiteHeader />
      <main id="main-content" className="mx-auto max-w-3xl flex-1 space-y-5 px-4 py-12 text-sm leading-loose text-[var(--text-secondary)] sm:px-6">
        <h1 className="font-display text-4xl font-bold text-[var(--text-primary)]">
          الشروط والأحكام — {APP_CONFIG.brandNameAr}
        </h1>
        <ul className="list-disc space-y-2 ps-6">
          <li>السعر الأساسي لأي قالب هو {APP_CONFIG.pricing.templatePriceEgp} ج.م (مع عرض إطلاق محدود يجعل أول هدية مجانية لكل مستخدم خلال فترة العرض)، بحدود استخدام عادلة لحماية جودة الخدمة.</li>
          <li>أنت مسؤول عن المحتوى الذي تقوم برفعه أو مشاركته، وتقر بامتلاك الحق في استخدام الصور والتسجيلات الصوتية المرفوعة.</li>
          <li>يُمنع استخدام المنصة لنشر أي محتوى مسيء أو مضايقات أو انتهاك خصوصية الآخرين أو ملفات ضارة.</li>
          <li>يحق لإدارة المنصة إيقاف أو حذف أي هدية تخالف هذه الشروط عند ورود بلاغ مؤكد.</li>
        </ul>
      </main>
      <SiteFooter />
    </div>
  );
}
