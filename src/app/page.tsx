import { getSession } from "@/lib/auth";
import { SiteFooter } from "@/components/ui/SiteFooter";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { LandingClient } from "@/components/landing/LandingClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getSession();
  return (
    <div className="flex min-h-[100dvh] flex-col">
      <SiteHeader isLoggedIn={Boolean(session)} userEmail={session?.email} />
      <div className="flex-1">
        <LandingClient />
      </div>
      <SiteFooter />
    </div>
  );
}
