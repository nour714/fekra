import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Wrench } from "lucide-react";
import { getSession } from "@/lib/auth";
import { GiftBuilder } from "@/components/builder/GiftBuilder";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { APP_CONFIG } from "@/lib/config";
import { dbRepo } from "@/lib/db";
import { isEffectiveFreePromoActive, isEffectiveGiftFreeForUser } from "@/lib/site-settings";
import { getLiveSiteSettings } from "@/lib/site-settings-server";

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
  const [session, sp, settings] = await Promise.all([
    getSession(),
    searchParams,
    getLiveSiteSettings(),
  ]);
  const isAdmin = session?.role === "admin";
  const isMaintenanceBlocked = settings.content.maintenanceEnabled && !isAdmin;

  let initialFreePromoEligible =
    settings.pricing.templatePriceEgp <= 0 || isEffectiveFreePromoActive(settings);
  let initialUsedFreeQuota = 0;

  if (session && !isAdmin && !sp.edit) {
    initialUsedFreeQuota = await dbRepo.countUserUsedFreeGiftQuota(session.userId);
    initialFreePromoEligible =
      settings.pricing.templatePriceEgp <= 0 ||
      isEffectiveGiftFreeForUser(settings, initialUsedFreeQuota);
  }

  return (
    <div className="min-h-[100dvh] bg-[var(--surface-canvas)]">
      <SiteHeader isLoggedIn={Boolean(session)} userEmail={session?.email} />
      <main id="main-content">
        {isMaintenanceBlocked ? (
          <div className="mx-auto flex min-h-[65vh] max-w-xl flex-col items-center justify-center px-4 text-center">
            <div className="w-full space-y-4 rounded-3xl border border-[var(--border-subtle)] bg-white p-8 shadow-sm">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
                <Wrench className="h-7 w-7" aria-hidden="true" />
              </div>
              <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
                استوديو التصميم في صيانة سريعة
              </h1>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                {settings.content.maintenanceMessage}
              </p>
              <Link
                href="/"
                className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[var(--accent-primary)] px-6 text-sm font-bold text-white"
              >
                العودة للرئيسية
              </Link>
            </div>
          </div>
        ) : (
          <Suspense
            fallback={
              <div className="flex min-h-[60vh] items-center justify-center text-sm text-[var(--text-secondary)]">
                جاري فتح استوديو التصميم…
              </div>
            }
          >
            <GiftBuilder
              initialIsLoggedIn={Boolean(session)}
              initialIsAdmin={isAdmin}
              initialFreePromoEligible={initialFreePromoEligible}
              initialUsedFreeQuota={initialUsedFreeQuota}
              editGiftId={sp.edit || null}
              siteSettings={settings}
            />
          </Suspense>
        )}
      </main>
    </div>
  );
}
