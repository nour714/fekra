import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import { AdminClient } from "@/components/admin/AdminClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "لوحة تحكم المشرف",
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
  return <AdminClient adminEmail={session.email} />;
}
