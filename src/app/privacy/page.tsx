import type { Metadata } from "next";
import { SiteFooter } from "@/components/ui/SiteFooter";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { APP_CONFIG } from "@/lib/config";

export const metadata: Metadata = {
  title: "سياسة الخصوصية",
  description: `تعرف على كيفية حماية خصوصية هداياك وصورك وبياناتك على منصة ${APP_CONFIG.brandNameAr}.`,
  alternates: { canonical: `${APP_CONFIG.appUrl}/privacy` },
};

export default function PrivacyPage() {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--surface-canvas)]">
      <SiteHeader />
      <main id="main-content" className="mx-auto max-w-3xl flex-1 space-y-5 px-4 py-12 text-sm leading-loose text-[var(--text-secondary)] sm:px-6">
        <h1 className="font-display text-4xl font-bold text-[var(--text-primary)]">
          سياسة الخصوصية — {APP_CONFIG.brandNameAr}
        </h1>
        <p>نحترم خصوصية لحظاتك الشخصية ونطبق ضوابط تقنية لحمايتها:</p>
        <ul className="list-disc space-y-2 ps-6">
          <li>روابط الهدايا عشوائية وغير قابلة للتخمين، وتُمنع محركات البحث من أرشفتها (`noindex`).</li>
          <li>عند تفعيل كلمة السر أو الكبسولة الزمنية لا يُرسل محتوى الهدية أو صورها أو الصوت إلا بعد التحقق على الخادم.</li>
          <li>تُحفظ كلمات السر بشكل مشفّر (`scrypt`) ولا تُخزّن كنص صريح أبداً.</li>
          <li>يتم ضغط الصور داخل متصفحك وإزالة بيانات الموقع الجغرافي (EXIF/GPS) قبل رفعها.</li>
          <li>يمكنك في أي وقت حذف هديتك نهائياً من لوحة «هداياي» ليتم مسح البيانات وملفات الوسائط المرتبطة بها.</li>
          <li>نخزن عناوين IP فقط بصيغة مشفرة مؤقتة لأغراض الحماية من التخمين وإرسال البلاغات.</li>
        </ul>
      </main>
      <SiteFooter />
    </div>
  );
}
