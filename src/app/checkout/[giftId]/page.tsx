import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import { CheckoutClient } from "@/components/checkout/CheckoutClient";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { getLiveSiteSettings } from "@/lib/site-settings-server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "إتمام الدفع وتفعيل الهدية",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ giftId: string }>;
}) {
  const [session, { giftId }, settings] = await Promise.all([
    getSession(),
    params,
    getLiveSiteSettings(),
  ]);
  if (!session) {
    redirect(`/auth?next=${encodeURIComponent(`/checkout/${giftId}`)}`);
  }

  return (
    <div className="min-h-[100dvh] bg-[var(--surface-canvas)]">
      <SiteHeader isLoggedIn userEmail={session.email} />
      <CheckoutClient giftId={giftId} siteSettings={settings} />
    </div>
  );
}
