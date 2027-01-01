"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Clock,
  Eye,
  Heart,
  Lock,
  Mic,
  QrCode,
  Sparkles,
  Wand2,
} from "lucide-react";
import { HOME_FAQS, OCCASION_PAGES } from "@/lib/occasions-seo";
import {
  getDefaultSiteSettings,
  getEffectiveTemplates,
  isEffectiveFreePromoActive,
  type SiteSettings,
} from "@/lib/site-settings";
import {
  CATEGORY_LABELS,
  getTemplateById,
  type TemplateCategory,
} from "@/lib/templates";

const CATEGORIES: Array<TemplateCategory | "all"> = [
  "all",
  "newyear",
  "couples",
  "birthday",
  "friends",
  "parents",
  "graduation",
  "apology",
  "baby",
];

const HERO_DEMO = getTemplateById("crimson-seal");

export function LandingClient({ settings }: { settings?: SiteSettings }) {
  const cfg = settings ?? getDefaultSiteSettings();
  const [activeCategory, setActiveCategory] = useState<TemplateCategory | "all">("all");
  const [sealCracked, setSealCracked] = useState(true);

  const visibleTemplates = getEffectiveTemplates(cfg, { category: activeCategory });
  const promoActive = isEffectiveFreePromoActive(cfg);
  const priceEgp = cfg.pricing.templatePriceEgp;
  const currencyAr = cfg.pricing.currencyAr;
  const isFreeAvailable = promoActive || priceEgp <= 0;
  const heroPrimaryCtaLabel =
    !isFreeAvailable && cfg.content.heroPrimaryCta.trim() === "اصنع هديتك مجاناً"
      ? "اصنع هديتك الآن"
      : cfg.content.heroPrimaryCta;

  return (
    <main id="main-content">
      {/* HERO — Thesis: Interactive wax-sealed envelope right above the fold */}
      <section className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--surface-canvas)] py-12 sm:py-20">
        <div
          className="pointer-events-none absolute -top-32 start-1/2 h-[420px] w-[420px] -translate-x-1/2 rounded-full opacity-20 blur-3xl"
          style={{ background: "radial-gradient(circle, #8E1F3F 0%, transparent 70%)" }}
          aria-hidden="true"
        />

        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-6 text-start lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-gold)]/40 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-gold-text)] shadow-2xs">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {cfg.content.heroBadgeCustomText ? (
                <span>{cfg.content.heroBadgeCustomText}</span>
              ) : promoActive ? (
                <span>
                  عرض محدود: أول هدية مجاناً بدل{" "}
                  <span className="line-through opacity-75">
                    {priceEgp} {currencyAr}
                  </span>
                </span>
              ) : (
                <span>
                  سعر القالب {priceEgp} {currencyAr} فقط — فودافون كاش / انستا باي
                </span>
              )}
            </div>

            <h1 className="font-display text-4xl font-bold leading-[1.2] text-[var(--text-primary)] sm:text-5xl lg:text-6xl">
              {cfg.content.heroTitleLine1}
              <span className="mt-1 block text-[var(--accent-primary)]">
                {cfg.content.heroTitleLine2}
              </span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
              {cfg.content.heroSubtitle}
            </p>

            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
              <Link
                href="/create"
                className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[var(--accent-primary)] px-7 text-base font-bold text-white shadow-lg shadow-[#8e1f3f]/20 transition-all hover:-translate-y-0.5 hover:bg-[var(--accent-primary-hover)] sm:w-auto"
              >
                <Wand2 className="h-5 w-5" aria-hidden="true" />
                <span>{heroPrimaryCtaLabel}</span>
              </Link>
              <Link
                href={`/demo/${cfg.templates.defaultTemplateId}`}
                className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full border border-[var(--border-subtle)] bg-white px-6 text-base font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-muted)] sm:w-auto"
              >
                <Eye className="h-5 w-5" aria-hidden="true" />
                <span>{cfg.content.heroSecondaryCta}</span>
              </Link>
            </div>
          </div>

          {/* Interactive Hero Envelope Showcase */}
          <div className="flex flex-col items-center lg:col-span-6">
            <div
              className="relative w-full max-w-md overflow-hidden rounded-[2rem] border border-[#642638] p-7 text-center text-[#FDF6F0] shadow-2xl sm:p-9"
              style={{ background: HERO_DEMO.theme.gradientBackdrop }}
            >
              <p className="text-xs font-medium text-[#E4C8CF]">
                {sealCracked
                  ? "اضغط على الظرف لتجربة الفتح والإغلاق 👇"
                  : "جرّب تضغط على الختم الشمعي هنا 👇"}
              </p>

              <button
                type="button"
                onClick={() => setSealCracked((prev) => !prev)}
                aria-label={sealCracked ? "إعادة إغلاق الظرف التجريبي" : "فتح الظرف التجريبي"}
                className="relative mx-auto mt-12 block aspect-[1.48/1] w-full max-w-[300px] cursor-pointer rounded-2xl border-0 bg-transparent p-0"
                style={{ perspective: "1000px" }}
              >
                <div className="absolute inset-0 z-0 rounded-2xl bg-[#4A1221] shadow-xl" />

                <motion.div
                  initial={false}
                  animate={sealCracked ? { y: -44, opacity: 1 } : { y: 4, opacity: 0 }}
                  transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                  className="paper-grain absolute inset-x-4 bottom-3 top-3 z-10 flex flex-col items-center justify-start rounded-xl border border-[#D9B16C]/50 bg-[#FBF4E9] px-4 pt-3.5 text-[#28141A] shadow-lg"
                >
                  <p className="font-display text-lg font-bold leading-snug">رسالة من القلب</p>
                  <p className="mt-1 max-w-[205px] text-[11px] leading-relaxed opacity-85">
                    «بعض اللحظات تستحق أن تُحفظ في ظرفٍ خاص للذكرى…»
                  </p>
                </motion.div>

                <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-2xl">
                  <div
                    className="absolute inset-0"
                    style={{
                      background: "linear-gradient(115deg, #4A1221 0%, #5C182A 100%)",
                      clipPath: "polygon(0 0, 52% 52%, 0 100%)",
                    }}
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background: "linear-gradient(245deg, #4A1221 0%, #5C182A 100%)",
                      clipPath: "polygon(100% 0, 48% 52%, 100% 100%)",
                    }}
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background: "linear-gradient(180deg, #5C182A 0%, #4A1221 100%)",
                      clipPath: "polygon(0 100%, 50% 47%, 100% 100%)",
                    }}
                  />
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    className="absolute inset-0 h-full w-full"
                  >
                    <polyline
                      points="0,100 50,47 100,100"
                      fill="none"
                      stroke="#D9B16C"
                      strokeOpacity="0.22"
                      strokeWidth="0.6"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>
                </div>

                <div
                  className="pointer-events-none absolute inset-0 z-20 rounded-2xl"
                  style={{ border: "1px solid rgba(217, 177, 108, 0.25)" }}
                />

                <motion.div
                  initial={false}
                  animate={sealCracked ? { rotateX: -165 } : { rotateX: 0 }}
                  transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                  style={{
                    transformOrigin: "top center",
                    backfaceVisibility: "hidden",
                    filter: "drop-shadow(0 6px 10px rgba(0, 0, 0, 0.28))",
                  }}
                  className="pointer-events-none absolute inset-x-0 top-0 z-30 h-full overflow-hidden rounded-t-2xl"
                >
                  <div
                    className="h-full w-full"
                    style={{
                      background: "linear-gradient(180deg, #5C182A 0%, #4A1221 100%)",
                      clipPath: "polygon(0 0, 100% 0, 50% 58%)",
                    }}
                  />
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    className="absolute inset-0 h-full w-full"
                  >
                    <polyline
                      points="0,0 50,58 100,0"
                      fill="none"
                      stroke="#D9B16C"
                      strokeOpacity="0.32"
                      strokeWidth="0.7"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>
                </motion.div>

                <div className="pointer-events-none absolute left-1/2 top-[56%] z-40 -translate-x-1/2 -translate-y-1/2">
                  <motion.div
                    initial={false}
                    animate={sealCracked ? { scale: 0, opacity: 0 } : { scale: 1, opacity: 1 }}
                    transition={{ duration: 0.25 }}
                  >
                    <div
                      className={`${sealCracked ? "" : "animate-seal-pulse"} flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#D9B16C] shadow-lg`}
                      style={{
                        background: "radial-gradient(circle at 30% 25%, #8E1B31, #290710 140%)",
                      }}
                    >
                      <Heart className="h-6 w-6 fill-current text-[#FFF7EB]" aria-hidden="true" />
                    </div>
                  </motion.div>
                </div>
              </button>

              <div className="mt-6 flex items-center justify-center gap-3">
                <Link
                  href="/demo/crimson-seal"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#C89B54] px-5 text-xs font-bold text-[#1D090F] transition-opacity hover:opacity-90"
                >
                  <span>شاهد التجربة كاملة</span>
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TEMPLATES GALLERY */}
      <section id="templates" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-3xl font-bold text-[var(--text-primary)] sm:text-4xl">
              قوالب لكل مناسبة طول السنة
            </h2>
            <p className="mt-2 max-w-xl text-sm text-[var(--text-secondary)] sm:text-base">
              مش للحب بس — أعياد ميلاد، أصدقاء، عيد الأم والأب، تخرّج، اعتذار، ومولود جديد. جرّب أي قالب حيّاً قبل ما تبدأ.
            </p>
          </div>
        </div>

        {/* Category Filter */}
        <div
          className="no-scrollbar mb-8 flex gap-2 overflow-x-auto pb-1"
          role="tablist"
          aria-label="تصفية القوالب حسب المناسبة"
        >
          {CATEGORIES.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategory(cat)}
                className={`min-h-[40px] shrink-0 rounded-full px-4 text-sm font-semibold transition-colors ${
                  active
                    ? "bg-[var(--surface-ink)] text-white"
                    : "border border-[var(--border-subtle)] bg-white text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            );
          })}
        </div>

        {/* Cards Grid */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleTemplates.map((tpl) => (
            <article
              key={tpl.id}
              className="group flex flex-col overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-white shadow-2xs transition-all hover:-translate-y-1 hover:shadow-xl"
            >
              {/* Visual Preview Header */}
              <div
                className="relative h-52 w-full overflow-hidden"
                style={{ background: tpl.theme.gradientBackdrop }}
              >
                <img
                  src={tpl.coverImage}
                  alt={tpl.coverAltAr}
                  loading="lazy"
                  width={960}
                  height={600}
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-black/25"
                  aria-hidden="true"
                />

                <span
                  className="absolute start-3.5 top-3.5 rounded-full bg-[#18131A]/75 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md"
                >
                  {tpl.categoryLabelAr}
                </span>

                <span className="absolute end-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-[#18131A] shadow-sm backdrop-blur-sm">
                  {promoActive ? (
                    <>
                      <span className="line-through opacity-50">
                        {priceEgp} {currencyAr}
                      </span>
                      <span className="text-[var(--accent-primary)]">مجاني لفترة محدودة</span>
                    </>
                  ) : priceEgp <= 0 ? (
                    <span className="text-[var(--accent-primary)]">مجاني</span>
                  ) : (
                    <span>
                      {priceEgp} {currencyAr}
                    </span>
                  )}
                </span>

                {/* Subtle template wax-seal emblem */}
                <div
                  className="absolute bottom-3 end-3.5 flex h-10 w-10 items-center justify-center rounded-full border-2 font-script text-sm text-[#FFF7EB] shadow-lg"
                  style={{
                    backgroundColor: tpl.theme.sealColor,
                    borderColor: tpl.theme.sealRim,
                  }}
                  aria-hidden="true"
                >
                  ف
                </div>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <h3 className="font-display text-2xl font-bold text-[var(--text-primary)]">
                  {tpl.nameAr}
                </h3>
                <p className="mt-0.5 text-xs font-medium text-[var(--accent-gold-text)]">
                  {tpl.taglineAr}
                </p>
                <p className="mt-2.5 flex-1 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {tpl.descriptionAr}
                </p>

                <div className="mt-5 grid grid-cols-2 gap-2.5">
                  <Link
                    href={`/demo/${tpl.slug}`}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
                  >
                    <Eye className="h-4 w-4" aria-hidden="true" />
                    <span>معاينة حية</span>
                  </Link>
                  <Link
                    href={`/create?template=${tpl.id}`}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3 text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    <span>استخدم القالب</span>
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* DIFFERENTIATORS */}
      <section className="border-y border-[var(--border-subtle)] bg-[var(--surface-muted)]/55 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-10 max-w-2xl">
            <h2 className="font-display text-3xl font-bold text-[var(--text-primary)] sm:text-4xl">
              تفاصيل صغيرة تصنع فرقاً كبيراً
            </h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)] sm:text-base">
              مصمّمة خصيصاً للموبايل وروابط واتساب — عشان اللحظة تشتغل صح من أول لمسة بدون أي أعطال.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Mic,
                title: "رسالة صوتية بصوتك",
                desc: "سجّل Voice Note مباشرة من موبايلك (متوافق مع iPhone وAndroid) ليسمعها مع فتح الهدية.",
              },
              {
                icon: Clock,
                title: "كبسولة زمنية حقيقية",
                desc: "اقفل هديتك بتاريخ ووقت محدد — يظهر عدّ تنازلي أنيق ولا يُكشف المحتوى قبل اللحظة.",
              },
              {
                icon: Lock,
                title: "كلمة سر تحمي خصوصيتك",
                desc: "حماية فعلية من السيرفر وروابط غير قابلة للتخمين، ومعاينة واتساب لا تسرّب الأسماء.",
              },
              {
                icon: Heart,
                title: "صياغة عربية مضبوطة النوع",
                desc: "تغيير تلقائي بين (لكَ / لكِ / لكم) في كل أزرار ونصوص الهدية بدون أخطاء لغوية.",
              },
              {
                icon: Sparkles,
                title: "كارت خدش + حروف فوق الصور",
                desc: "اخفِ وعداً أو مفاجأة تحت بطاقة تُكشط باللمس، واربط كل صورة بحرف يشكّل كلمة خاصة.",
              },
              {
                icon: QrCode,
                title: "رابط فوري وQR للطباعة",
                desc: "فور النشر تحصل على رابط مباشر ورمز QR بصيغة PNG وSVG جاهز للطباعة أو المشاركة.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-3xl border border-[var(--border-subtle)] bg-white p-6"
                >
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--surface-muted)] text-[var(--accent-primary)]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* OCCASION GUIDES + FAQ (SEO + Helpful Answers) */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
        <div className="mb-10">
          <h2 className="font-display text-3xl font-bold text-[var(--text-primary)] sm:text-4xl">
            اختر هديتك حسب المناسبة
          </h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            أفكار جاهزة وقوالب مخصصة لكل مناسبة طوال السنة.
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            {OCCASION_PAGES.map((occ) => (
              <Link
                key={occ.slug}
                href={`/occasions/${occ.slug}`}
                className="inline-flex min-h-[42px] items-center rounded-full border border-[var(--border-subtle)] bg-white px-4 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
              >
                {occ.navLabelAr}
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-3xl border border-[var(--border-subtle)] bg-white p-6 sm:p-8">
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            الأسئلة الشائعة عن {cfg.content.brandNameAr}
          </h2>
          <div className="mt-5 divide-y divide-[var(--border-subtle)]">
            {HOME_FAQS.map((faq, idx) => {
              const question =
                idx === 0 && !isFreeAvailable
                  ? `كم سعر القالب في ${cfg.content.brandNameAr}؟`
                  : faq.question;
              const answer =
                idx === 0
                  ? isFreeAvailable
                    ? `السعر الأساسي لأي قالب هو ${priceEgp} ${currencyAr} فقط (دفع مرة واحدة عبر فودافون كاش أو انستا باي مع رفع إيصال التحويل). وخلال العرض المجاني الحالي، أول ${cfg.pricing.freePromoGiftsPerUser === 1 ? "هدية متاحة مجاناً" : `${cfg.pricing.freePromoGiftsPerUser} هدايا متاحة مجاناً`} لكل مستخدم.`
                    : `سعر القالب هو ${priceEgp} ${currencyAr} فقط (دفع لمرة واحدة عبر فودافون كاش أو انستا باي مع رفع إيصال التحويل، وبمجرد تأكيد الإدارة يُفتح لك استوديو التصميم فوراً).`
                  : faq.answer;
              return (
                <details key={faq.question} className="group py-4 first:pt-0 last:pb-0">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-bold text-[var(--text-primary)] sm:text-base">
                    <span>{question}</span>
                    <span className="text-lg font-normal text-[var(--accent-primary)] transition-transform group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {answer}
                  </p>
                </details>
              );
            })}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 sm:py-20">
        <h2 className="font-display text-3xl font-bold text-[var(--text-primary)] sm:text-5xl">
          جاهز تفرح شخص غالي عليك النهاردة؟
        </h2>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
          {isFreeAvailable
            ? `التجربة مجانية لأول هدية خلال فترة العرض على ${cfg.content.brandNameAr} — بدون بطاقة بنكية وبدون انتظار.`
            : `سعر الهدية ${priceEgp} ${currencyAr} فقط لمرة واحدة عبر إنستاباي أو فودافون كاش — بدون اشتراكات وبدون تعقيد.`}
        </p>
        <Link
          href="/create"
          className="mt-7 inline-flex min-h-[54px] items-center justify-center gap-2 rounded-full bg-[var(--accent-primary)] px-9 text-base font-bold text-white shadow-lg shadow-[#8e1f3f]/25 transition-transform hover:-translate-y-0.5 hover:bg-[var(--accent-primary-hover)]"
        >
          <Sparkles className="h-5 w-5" aria-hidden="true" />
          <span>{isFreeAvailable ? "ابدأ هديتك الآن مجاناً" : "ابدأ هديتك الآن"}</span>
        </Link>
      </section>
    </main>
  );
}
