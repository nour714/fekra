import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import { AdminClient } from "@/components/admin/AdminClient";
import { SiteHeader } from "@/components/ui/SiteHeader";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "لوحة الإشراف",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const session = await getSession();
  if (!session) {
    redirect("/auth?next=/admin");
  }
  if (session.role !== "admin") {
    redirect("/dashboard");
  }
  return (
    <div className="min-h-[100dvh] bg-[var(--surface-canvas)]">
      <SiteHeader isLoggedIn userEmail={session.email} />
      <AdminClient />
    </div>
  );
}
