import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import { getSession } from "@/lib/auth";
import { AdminClient } from "@/components/admin/AdminClient";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-cairo",
  display: "swap",
});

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
  return (
    <div className={`${cairo.variable} admin-cairo`}>
      <AdminClient adminEmail={session.email} />
    </div>
  );
}
