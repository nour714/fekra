import { Suspense } from "react";
import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import { GiftBuilder } from "@/components/builder/GiftBuilder";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { APP_CONFIG } from "@/lib/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "اصنع هديتك الرقمية التفاعلية مجاناً",
  description:
    "استوديو تصميم الهدايا الرقمية التفاعلية: اختر قالباً، أضف صورك ورسالتك الصوتية وكلمة السر بمعاينة حية، وانشر فوراً برابط خاص وQR Code.",
  alternates: { canonical: `${APP_CONFIG.appUrl}/create` },
};

export default async function CreateGiftPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const [session, sp] = await Promise.all([getSession(), searchParams]);
  return (
    <div className="min-h-[100dvh] bg-[var(--surface-canvas)]">
      <SiteHeader isLoggedIn={Boolean(session)} userEmail={session?.email} />
      <main id="main-content">
        <Suspense
          fallback={
            <div className="flex min-h-[60vh] items-center justify-center text-sm text-[var(--text-secondary)]">
              جاري فتح استوديو التصميم…
            </div>
          }
        >
          <GiftBuilder initialIsLoggedIn={Boolean(session)} editGiftId={sp.edit || null} />
        </Suspense>
      </main>
    </div>
  );
}
