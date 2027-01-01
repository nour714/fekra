import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GiftExperience } from "@/components/gift/GiftExperience";
import { JsonLd } from "@/components/seo/JsonLd";
import { APP_CONFIG } from "@/lib/config";
import { DEMO_GIFTS } from "@/lib/demo-gifts";
import { isEffectiveFreePromoActive } from "@/lib/site-settings";
import { getLiveSiteSettings } from "@/lib/site-settings-server";
import { getTemplateById, TEMPLATES } from "@/lib/templates";

export const revalidate = 60;

type PageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return TEMPLATES.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const tpl = getTemplateById(slug);
  const url = `${APP_CONFIG.appUrl}/demo/${tpl.slug}`;
  return {
    title: `معاينة قالب ${tpl.nameAr} — ${tpl.categoryLabelAr}`,
    description: tpl.descriptionAr,
    alternates: { canonical: url },
    openGraph: {
      title: `معاينة قالب ${tpl.nameAr} | ${APP_CONFIG.brandNameAr}`,
      description: tpl.descriptionAr,
      url,
      locale: "ar_EG",
    },
  };
}

export default async function DemoTemplatePage({ params }: PageProps) {
  const [{ slug }, settings] = await Promise.all([params, getLiveSiteSettings()]);
  const demo = DEMO_GIFTS[slug];
  if (!demo) {
    notFound();
  }
  const tpl = getTemplateById(slug);
  const isFreePromoActive =
    settings.pricing.templatePriceEgp <= 0 || isEffectiveFreePromoActive(settings);
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: APP_CONFIG.brandNameAr, item: APP_CONFIG.appUrl },
      {
        "@type": "ListItem",
        position: 2,
        name: `معاينة ${tpl.nameAr}`,
        item: `${APP_CONFIG.appUrl}/demo/${tpl.slug}`,
      },
    ],
  };

  return (
    <>
      <JsonLd data={breadcrumb} />
      <GiftExperience gift={demo} isFreePromoActive={isFreePromoActive} />
    </>
  );
}
