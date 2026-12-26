import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { hasSupabaseConfig } from "@/lib/config";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { ResetPasswordClient } from "@/components/auth/ResetPasswordClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "تعيين كلمة السر",
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage() {
  const session = await getSession();
  if (!session) {
    redirect("/auth?next=/auth/reset-password");
  }

  return (
    <div className="min-h-[100dvh] bg-[var(--surface-canvas)]">
      <SiteHeader isLoggedIn userEmail={session.email} />
      <main id="main-content">
        <ResetPasswordClient
          userEmail={session.email}
          supabaseEnabled={hasSupabaseConfig()}
        />
      </main>
    </div>
  );
}
