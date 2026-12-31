import { getSession } from "@/lib/auth";
import { APP_CONFIG } from "@/lib/config";
import { HOME_FAQS } from "@/lib/occasions-seo";
import { getLiveSiteSettings } from "@/lib/site-settings-server";
import { JsonLd } from "@/components/seo/JsonLd";
import { PromoBanner } from "@/components/ui/PromoBanner";
import { SiteFooter } from "@/components/ui/SiteFooter";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { LandingClient } from "@/components/landing/LandingClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [session, settings] = await Promise.all([getSession(), getLiveSiteSettings()]);

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: `${APP_CONFIG.brandNameAr} (${APP_CONFIG.brandNameEn})`,
    url: APP_CONFIG.appUrl,
    inLanguage: "ar",
    publisher: {
      "@type": "Organization",
      name: `${APP_CONFIG.brandNameAr} (${APP_CONFIG.brandNameEn})`,
      url: APP_CONFIG.appUrl,
      logo: `${APP_CONFIG.appUrl}/logo.svg`,
    },
    description:
      "منصة عربية لصناعة الهدايا الرقمية التفاعلية ومشاركتها عبر رابط خاص وQR Code.",
  };

  const webAppSchema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: `${APP_CONFIG.brandNameAr} — هدايا رقمية تفاعلية`,
    url: `${APP_CONFIG.appUrl}/create`,
    applicationCategory: "LifestyleApplication",
    operatingSystem: "Any",
    inLanguage: "ar",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "EGP",
    },
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: HOME_FAQS.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <JsonLd data={websiteSchema} />
      <JsonLd data={webAppSchema} />
      <JsonLd data={faqSchema} />
      {settings.content.announcementEnabled && settings.content.announcementText ? (
        <div
          role="status"
          className="border-b border-amber-300/40 bg-amber-50 px-4 py-2 text-center text-xs font-semibold text-amber-950 sm:text-sm"
        >
          {settings.content.announcementText}
        </div>
      ) : null}
      <PromoBanner settings={settings} />
      <SiteHeader isLoggedIn={Boolean(session)} userEmail={session?.email} />
      <div className="flex-1">
        <LandingClient settings={settings} />
      </div>
      <SiteFooter settings={settings} />
    </div>
  );
}
