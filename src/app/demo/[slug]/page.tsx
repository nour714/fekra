import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GiftExperience } from "@/components/gift/GiftExperience";
import { DEMO_GIFTS } from "@/lib/demo-gifts";
import { getTemplateById, TEMPLATES } from "@/lib/templates";

type PageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return TEMPLATES.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const tpl = getTemplateById(slug);
  return {
    title: `معاينة قالب ${tpl.nameAr}`,
    description: tpl.descriptionAr,
  };
}

export default async function DemoTemplatePage({ params }: PageProps) {
  const { slug } = await params;
  const demo = DEMO_GIFTS[slug];
  if (!demo) {
    notFound();
  }
  return <GiftExperience gift={demo} />;
}
