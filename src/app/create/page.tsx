import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Wrench } from "lucide-react";
import { getSession } from "@/lib/auth";
import { GiftBuilder } from "@/components/builder/GiftBuilder";
import { PrepaidGate } from "@/components/create/PrepaidGate";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { APP_CONFIG } from "@/lib/config";
import { dbRepo } from "@/lib/db";
import { isEffectiveFreePromoActive, isEffectiveGiftFreeForUser } from "@/lib/site-settings";
import { getLiveSiteSettings } from "@/lib/site-settings-server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "اصنع هديتك الرقمية التفاعلية",
  description:
    "استوديو تصميم الهدايا الرقمية التفاعلية: اختر قالباً، أضف صورك ورسالتك الصوتية وكلمة السر بمعاينة حية، وانشر فوراً برابط خاص وQR Code.",
  alternates: { canonical: `${APP_CONFIG.appUrl}/create` },
};

export default async function CreateGiftPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; template?: string }>;
}) {
  const [session, sp, settings] = await Promise.all([
    getSession(),
    searchParams,
    getLiveSiteSettings(),
  ]);
  const isAdmin = session?.role === "admin";
  const isMaintenanceBlocked = settings.content.maintenanceEnabled && !isAdmin;
  const editGiftId = sp.edit?.trim() || null;
  const templateParam = sp.template?.trim() || null;
  const checkoutPath = templateParam
    ? `/checkout?template=${encodeURIComponent(templateParam)}`
    : "/checkout";
  const demoSlug = templateParam || settings.templates.defaultTemplateId || "crimson-seal";

  let initialFreePromoEligible =
    settings.pricing.templatePriceEgp <= 0 || isEffectiveFreePromoActive(settings);
  let initialUsedFreeQuota = 0;
  let hasPaidCredit = false;
  let showPrepaidGate = false;
  let rejectedNote: string | null = null;
  let quotaReached = false;

  if (!isMaintenanceBlocked && !editGiftId && !isAdmin && settings.pricing.templatePriceEgp > 0) {
    if (session) {
      const [usedFreeQuota, prepaidState, activeGiftsCount] = await Promise.all([
        dbRepo.countUserUsedFreeGiftQuota(session.userId),
        dbRepo.getUserPrepaidOrderState(session.userId),
        dbRepo.countActiveGiftsByUser(session.userId),
      ]);
      initialUsedFreeQuota = usedFreeQuota;
      initialFreePromoEligible = isEffectiveGiftFreeForUser(settings, usedFreeQuota);
      hasPaidCredit = prepaidState.approvedCreditsCount > 0;

      if (!hasPaidCredit && !initialFreePromoEligible) {
        // User has already uploaded a receipt and is waiting for admin confirmation -> lock builder
        if (prepaidState.pendingOrder) {
          redirect(checkoutPath);
        }
        // Otherwise show price & agreement gate before login/receipt upload
        showPrepaidGate = true;
        rejectedNote =
          prepaidState.latestRejectedOrder?.adminNote ||
          (prepaidState.latestRejectedOrder
            ? "يرجى التأكد من وضوح صورة إيصال التحويل وإعادة الرفع."
            : null);
        quotaReached = activeGiftsCount >= settings.quotas.maxActiveGiftsPerUser;
      }
    } else {
      // Guest visitor: when free promo is inactive/expired, show price & agreement first -> auth -> checkout
      if (!isEffectiveFreePromoActive(settings)) {
        showPrepaidGate = true;
        initialFreePromoEligible = false;
      }
    }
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
        ) : showPrepaidGate ? (
          <PrepaidGate
            isLoggedIn={Boolean(session)}
            siteSettings={settings}
            nextHref={
              session
                ? checkoutPath
                : `/auth?next=${encodeURIComponent(checkoutPath)}`
            }
            demoSlug={demoSlug}
            usedFreeQuota={initialUsedFreeQuota}
            rejectedNote={rejectedNote}
            quotaReached={quotaReached}
          />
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
              hasPaidCredit={hasPaidCredit}
              editGiftId={editGiftId}
              siteSettings={settings}
            />
          </Suspense>
        )}
      </main>
    </div>
  );
}
