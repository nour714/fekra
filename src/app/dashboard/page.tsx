import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import { dbRepo } from "@/lib/db";
import { DashboardClient } from "@/components/dashboard/DashboardClient";
import { SiteHeader } from "@/components/ui/SiteHeader";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "هداياي",
  robots: { index: false, follow: false },
};

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) {
    redirect("/auth?next=/dashboard");
  }

  const rawGifts = await dbRepo.listGiftsByUser(session.userId);
  const gifts = rawGifts.map((g) => ({
    id: g.id,
    templateId: g.templateId,
    publicToken: g.publicToken,
    customSlug: g.customSlug,
    status: g.status,
    senderName: g.senderName,
    recipientName: g.recipientName,
    hasSecretWord: Boolean(g.secretWordHash),
    unlockAt: g.unlockAt,
    viewCount: g.viewCount,
    createdAt: g.createdAt,
  }));

  return (
    <div className="min-h-[100dvh] bg-[var(--surface-canvas)]">
      <SiteHeader isLoggedIn userEmail={session.email} />
      <DashboardClient
        initialGifts={gifts}
        userEmail={session.email}
        isAdmin={session.role === "admin"}
      />
    </div>
  );
}
