import type { Metadata } from "next";
import { RecipientGateClient } from "@/components/gift/RecipientGateClient";
import { APP_CONFIG } from "@/lib/config";
import { dbRepo } from "@/lib/db";
import { isTimeCapsuleLocked } from "@/lib/gift-view";
import { isEffectiveFreePromoActive } from "@/lib/site-settings";
import { getLiveSiteSettings } from "@/lib/site-settings-server";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ token: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { token } = await params;
  const gift = await dbRepo.getGiftByTokenOrSlug(token).catch(() => null);

  // Strict privacy: never expose recipient/sender names or letter body in WhatsApp OG preview when locked!
  const isProtected =
    !gift ||
    gift.status !== "active" ||
    Boolean(gift.secretWordHash) ||
    isTimeCapsuleLocked(gift);

  const safeTitle = isProtected
    ? `وصلتك هدية خاصة 💌 | ${APP_CONFIG.brandNameAr}`
    : gift.publicPreviewTitle || `وصلتك هدية خاصة 💌 | ${APP_CONFIG.brandNameAr}`;

  return {
    title: safeTitle,
    description: "اضغط لفتح هديتك الرقمية التفاعلية الخاصة.",
    robots: {
      index: false,
      follow: false,
      noarchive: true,
    },
    openGraph: {
      title: safeTitle,
      description: "افتح الرابط للاستمتاع بالهدية الخاصة.",
    },
  };
}

export default async function RecipientGiftPage({ params }: PageProps) {
  const [{ token }, settings] = await Promise.all([params, getLiveSiteSettings()]);
  const isFreePromoActive =
    settings.pricing.templatePriceEgp <= 0 || isEffectiveFreePromoActive(settings);
  return <RecipientGateClient token={token} isFreePromoActive={isFreePromoActive} />;
}
