import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthClient } from "@/components/auth/AuthClient";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { allowLocalDevAuth, hasSupabaseConfig, isProductionRuntime } from "@/lib/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "تسجيل الدخول",
};

export default function AuthPage() {
  const supabaseEnabled = hasSupabaseConfig();
  const devAuthEnabled = allowLocalDevAuth() && !supabaseEnabled && !isProductionRuntime();
  return (
    <div className="min-h-[100dvh] bg-[var(--surface-canvas)]">
      <SiteHeader />
      <main id="main-content">
        <Suspense fallback={null}>
          <AuthClient supabaseEnabled={supabaseEnabled} devAuthEnabled={devAuthEnabled} />
        </Suspense>
      </main>
    </div>
  );
}
