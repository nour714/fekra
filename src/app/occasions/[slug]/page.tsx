import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2, Eye, Sparkles } from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import { SiteFooter } from "@/components/ui/SiteFooter";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { APP_CONFIG } from "@/lib/config";
import { getOccasionBySlug, OCCASION_PAGES } from "@/lib/occasions-seo";
import { isEffectiveFreePromoActive } from "@/lib/site-settings";
import { getLiveSiteSettings } from "@/lib/site-settings-server";
import { getTemplateById } from "@/lib/templates";

export const revalidate = 60;

type PageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return OCCASION_PAGES.map((o) => ({ slug: o.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const occ = getOccasionBySlug(slug);
  if (!occ) return {};
  const url = `${APP_CONFIG.appUrl}/occasions/${occ.slug}`;
  return {
    title: occ.seoTitle,
    description: occ.seoDescription,
    alternates: { canonical: url },
    openGraph: {
      title: `${occ.seoTitle} | ${APP_CONFIG.brandNameAr}`,
      description: occ.seoDescription,
      url,
      type: "article",
      locale: "ar_EG",
    },
    twitter: {
      card: "summary_large_image",
      title: occ.seoTitle,
      description: occ.seoDescription,
    },
  };
}

export default async function OccasionLandingPage({ params }: PageProps) {
  const [{ slug }, settings] = await Promise.all([params, getLiveSiteSettings()]);
  const occ = getOccasionBySlug(slug);
  if (!occ) notFound();

  const tpl = getTemplateById(occ.templateId);
  const isFreeAvailable =
    settings.pricing.templatePriceEgp <= 0 || isEffectiveFreePromoActive(settings);
  const pageUrl = `${APP_CONFIG.appUrl}/occasions/${occ.slug}`;

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: APP_CONFIG.brandNameAr, item: APP_CONFIG.appUrl },
      { "@type": "ListItem", position: 2, name: occ.navLabelAr, item: pageUrl },
    ],
  };

  const faqSchema =
    occ.faqs.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: occ.faqs.map((f) => ({
            "@type": "Question",
            name: f.question,
            acceptedAnswer: { "@type": "Answer", text: f.answer },
          })),
        }
      : null;

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--surface-canvas)]">
      <JsonLd data={breadcrumbSchema} />
      {faqSchema ? <JsonLd data={faqSchema} /> : null}
      <SiteHeader />

      <main id="main-content" className="mx-auto max-w-4xl flex-1 px-4 py-10 sm:px-6 sm:py-16">
        <nav aria-label="مسار التنقل" className="mb-6 flex items-center gap-2 text-xs text-[var(--text-secondary)]">
          <Link href="/" className="inline-flex min-h-[36px] items-center gap-1 hover:text-[var(--text-primary)]">
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span>الرئيسية</span>
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-semibold text-[var(--text-primary)]">{occ.navLabelAr}</span>
        </nav>

        <section
          className="relative overflow-hidden rounded-[2rem] border shadow-xl"
          style={{
            background: tpl.theme.gradientBackdrop,
            color: tpl.theme.text,
            borderColor: tpl.theme.surfaceBorder,
          }}
        >
          <div className="relative h-48 w-full overflow-hidden sm:h-60">
            <img
              src={tpl.coverImage}
              alt={tpl.coverAltAr}
              width={960}
              height={600}
              className="h-full w-full object-cover"
            />
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent"
              aria-hidden="true"
            />
            <span
              className="absolute bottom-4 start-6 inline-block rounded-full bg-[#18131A]/80 px-3.5 py-1 text-xs font-semibold text-white backdrop-blur-md"
            >
              قالب مقترح: {tpl.nameAr}
            </span>
          </div>

          <div className="p-7 sm:p-10">
          <h1 className="font-display text-3xl font-bold leading-tight sm:text-5xl">
            {occ.h1}
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed sm:text-base" style={{ color: tpl.theme.textMuted }}>
            {occ.intro}
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link
              href={`/create?template=${tpl.id}`}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full px-6 text-sm font-bold shadow-md transition-opacity hover:opacity-95 sm:w-auto"
              style={{ backgroundColor: tpl.theme.accent, color: tpl.theme.accentText }}
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{isFreeAvailable ? "ابدأ تصميم هديتك مجاناً" : "ابدأ تصميم هديتك الآن"}</span>
            </Link>
            <Link
              href={`/demo/${tpl.slug}`}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border px-6 text-sm font-semibold sm:w-auto"
              style={{ borderColor: tpl.theme.surfaceBorder, color: tpl.theme.text }}
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
              <span>جرّب الديمو الحي</span>
            </Link>
          </div>
          </div>
        </section>

        <section className="mt-10 rounded-3xl border border-[var(--border-subtle)] bg-white p-6 sm:p-8">
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            أفكار تخلي هديتك لا تُنسى
          </h2>
          <ul className="mt-4 space-y-3">
            {occ.ideas.map((idea) => (
              <li key={idea} className="flex items-start gap-2.5 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
                <span>{idea}</span>
              </li>
            ))}
          </ul>
        </section>

        {occ.faqs.length > 0 ? (
          <section className="mt-8 rounded-3xl border border-[var(--border-subtle)] bg-white p-6 sm:p-8">
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
              أسئلة شائعة
            </h2>
            <div className="mt-4 space-y-4">
              {occ.faqs.map((faq) => (
                <div key={faq.question} className="border-b border-[var(--border-subtle)] pb-4 last:border-b-0 last:pb-0">
                  <h3 className="text-base font-bold text-[var(--text-primary)]">{faq.question}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">{faq.answer}</p>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <section className="mt-10">
          <h2 className="mb-3 font-display text-xl font-bold text-[var(--text-primary)]">
            مناسبات أخرى على {APP_CONFIG.brandNameAr}
          </h2>
          <div className="flex flex-wrap gap-2">
            {OCCASION_PAGES.filter((o) => o.slug !== occ.slug).map((other) => (
              <Link
                key={other.slug}
                href={`/occasions/${other.slug}`}
                className="inline-flex min-h-[40px] items-center rounded-full border border-[var(--border-subtle)] bg-white px-4 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
              >
                {other.navLabelAr}
              </Link>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
