import { redirect } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { Wrench } from "lucide-react";
import { getSession } from "@/lib/auth";
import { PrepaidCheckoutClient } from "@/components/checkout/PrepaidCheckoutClient";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { dbRepo } from "@/lib/db";
import { isEffectiveGiftFreeForUser } from "@/lib/site-settings";
import { getLiveSiteSettings } from "@/lib/site-settings-server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "إتمام الدفع ورفع إيصال التحويل",
  robots: { index: false, follow: false },
};

export default async function PrepaidCheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string }>;
}) {
  const [session, sp, settings] = await Promise.all([
    getSession(),
    searchParams,
    getLiveSiteSettings(),
  ]);

  const templateParam = sp.template?.trim() || null;
  const selfPath = templateParam
    ? `/checkout?template=${encodeURIComponent(templateParam)}`
    : "/checkout";
  const createPath = templateParam
    ? `/create?template=${encodeURIComponent(templateParam)}`
    : "/create";

  if (!session) {
    redirect(`/auth?next=${encodeURIComponent(selfPath)}`);
  }

  const isAdmin = session.role === "admin";
  if (settings.content.maintenanceEnabled && !isAdmin) {
    return (
      <div className="min-h-[100dvh] bg-[var(--surface-canvas)]">
        <SiteHeader isLoggedIn userEmail={session.email} />
        <main id="main-content" className="mx-auto flex min-h-[65vh] max-w-xl flex-col items-center justify-center px-4 text-center">
          <div className="w-full space-y-4 rounded-3xl border border-[var(--border-subtle)] bg-white p-8 shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
              <Wrench className="h-7 w-7" aria-hidden="true" />
            </div>
            <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              المنصة في صيانة سريعة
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
        </main>
      </div>
    );
  }

  const [prepaidState, usedFreeQuota, activeGiftsCount] = await Promise.all([
    dbRepo.getUserPrepaidOrderState(session.userId),
    dbRepo.countUserUsedFreeGiftQuota(session.userId),
    dbRepo.countActiveGiftsByUser(session.userId),
  ]);

  const canCreateFree =
    isAdmin ||
    settings.pricing.templatePriceEgp <= 0 ||
    isEffectiveGiftFreeForUser(settings, usedFreeQuota);

  // If user is admin or eligible for a free gift (and has no pending/approved order to show), go straight to /create
  if (canCreateFree && prepaidState.approvedCreditsCount === 0 && !prepaidState.pendingOrder) {
    redirect(createPath);
  }

  const quotaReached =
    !isAdmin &&
    activeGiftsCount + prepaidState.approvedCreditsCount >= settings.quotas.maxActiveGiftsPerUser;

  return (
    <div className="min-h-[100dvh] bg-[var(--surface-canvas)]">
      <SiteHeader isLoggedIn userEmail={session.email} />
      <PrepaidCheckoutClient
        templateParam={templateParam}
        siteSettings={settings}
        initialState={{
          approvedCreditsCount: prepaidState.approvedCreditsCount,
          pendingOrder: prepaidState.pendingOrder
            ? {
                ...prepaidState.pendingOrder,
                receiptUrl: `/api/media/${prepaidState.pendingOrder.receiptMediaId}`,
              }
            : null,
          latestRejectedOrder: prepaidState.latestRejectedOrder
            ? {
                ...prepaidState.latestRejectedOrder,
                receiptUrl: `/api/media/${prepaidState.latestRejectedOrder.receiptMediaId}`,
              }
            : null,
          amountEgp: settings.pricing.templatePriceEgp,
          canCreateFree,
          quotaReached,
          maxActiveGifts: settings.quotas.maxActiveGiftsPerUser,
        }}
      />
    </div>
  );
}
