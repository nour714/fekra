import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import { CheckoutClient } from "@/components/checkout/CheckoutClient";
import { SiteHeader } from "@/components/ui/SiteHeader";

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
  const session = await getSession();
  const { giftId } = await params;
  if (!session) {
    redirect(`/auth?next=${encodeURIComponent(`/checkout/${giftId}`)}`);
  }

  return (
    <div className="min-h-[100dvh] bg-[var(--surface-canvas)]">
      <SiteHeader isLoggedIn userEmail={session.email} />
      <CheckoutClient giftId={giftId} />
    </div>
  );
}
