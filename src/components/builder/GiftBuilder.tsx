"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  Lock,
  Music,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { AUDIO_LIBRARY, getAudioTrackById } from "@/lib/audio-library";
import { APP_CONFIG } from "@/lib/config";
import type { RecipientGender, SenderGender } from "@/lib/copy-gender";
import type { RecipientGiftView } from "@/lib/db/types";
import {
  getDefaultSiteSettings,
  getEffectiveTemplates,
  isEffectiveFreePromoActive,
  type SiteSettings,
} from "@/lib/site-settings";
import { getTemplateById } from "@/lib/templates";
import { GiftExperience } from "../gift/GiftExperience";
import { ArabicDatePicker } from "../ui/ArabicDatePicker";
import { CustomSelect } from "../ui/CustomSelect";
import { QrModal } from "../ui/QrModal";
import { type BuilderPhotoItem, ImageUploader } from "./ImageUploader";
import { VoiceRecorder } from "./VoiceRecorder";

interface DraftState {
  templateId: string;
  senderGender: SenderGender;
  recipientGender: RecipientGender;
  senderName: string;
  recipientName: string;
  secretWord: string;
  secretWordHint: string;
  customSlug: string;
  unlockAt: string;
  songRef: string;
  externalSongUrl: string;
  letterTitle: string;
  letterBody: string;
  counterEnabled: boolean;
  counterLabel: string;
  counterDate: string;
  revealWord: string;
  scratchEnabled: boolean;
  scratchTitle: string;
  scratchText: string;
  finalEnabled: boolean;
  finalTitle: string;
  finalMessage: string;
  reasonsText: string;
  showViralFooter: boolean;
  voiceNoteMediaId: string | null;
  voiceNotePreviewUrl: string | null;
  photos: BuilderPhotoItem[];
}

const DRAFT_KEY = "fekra_builder_draft_v1";

const STEPS = [
  { id: 0, label: "القالب والأسماء" },
  { id: 1, label: "الحماية والموعد" },
  { id: 2, label: "الرسالة والعداد" },
  { id: 3, label: "الصوت والصور" },
  { id: 4, label: "المفاجأة والنشر" },
];

function makeInitialDraft(templateId: string): DraftState {
  const tpl = getTemplateById(templateId);
  return {
    templateId: tpl.id,
    senderGender: "male",
    recipientGender: "female",
    senderName: "",
    recipientName: "",
    secretWord: "",
    secretWordHint: "",
    customSlug: "",
    unlockAt: "",
    songRef: tpl.recommendedAudioId,
    externalSongUrl: "",
    letterTitle: "رسالة من قلبي",
    letterBody: "",
    counterEnabled: true,
    counterLabel: tpl.defaultCounterLabel,
    counterDate: "2024-02-14",
    revealWord: tpl.defaultRevealWord,
    scratchEnabled: true,
    scratchTitle: "اكشط المفاجأة",
    scratchText: tpl.defaultScratchText,
    finalEnabled: true,
    finalTitle: "رسالة أخيرة",
    finalMessage: tpl.defaultFinalMessage,
    reasonsText: tpl.sampleReasons.join("\n"),
    showViralFooter: true,
    voiceNoteMediaId: null,
    voiceNotePreviewUrl: null,
    photos: [],
  };
}

function toLocalDateTimeInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
}

interface GiftBuilderProps {
  initialIsLoggedIn: boolean;
  initialIsAdmin?: boolean;
  initialFreePromoEligible?: boolean;
  initialUsedFreeQuota?: number;
  editGiftId?: string | null;
  siteSettings?: SiteSettings;
}

export function GiftBuilder({
  initialIsLoggedIn,
  initialIsAdmin = false,
  initialFreePromoEligible,
  initialUsedFreeQuota = 0,
  editGiftId,
  siteSettings,
}: GiftBuilderProps) {
  const cfg = siteSettings ?? getDefaultSiteSettings();
  const activeTemplates = useMemo(() => getEffectiveTemplates(cfg), [cfg]);
  const router = useRouter();
  const params = useSearchParams();
  const queryTemplate = params.get("template") || cfg.templates.defaultTemplateId || "crimson-seal";

  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<DraftState>(() => makeInitialDraft(queryTemplate));
  const [hydrated, setHydrated] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [publishedUrl, setPublishedUrl] = useState<string | null>(null);
  const [isLoggedIn] = useState(initialIsLoggedIn);
  const [isAdmin] = useState(initialIsAdmin);
  const [freePromoEligible] = useState<boolean>(() =>
    typeof initialFreePromoEligible === "boolean"
      ? initialFreePromoEligible
      : cfg.pricing.templatePriceEgp <= 0 || isEffectiveFreePromoActive(cfg)
  );
  const [paidGateAccepted, setPaidGateAccepted] = useState(false);

  // Restore saved local draft or fetch existing gift in edit mode
  useEffect(() => {
    if (editGiftId) {
      fetch(`/api/gifts/${encodeURIComponent(editGiftId)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.gift) {
            const g = data.gift;
            const mediaMap = new Map<string, string>(
              (g.media || []).map((m: { id: string; url: string }) => [m.id, m.url])
            );
            setDraft({
              templateId: g.templateId,
              senderGender: g.senderGender,
              recipientGender: g.recipientGender,
              senderName: g.senderName,
              recipientName: g.recipientName,
              secretWord: "",
              secretWordHint: g.secretWordHint || "",
              customSlug: g.customSlug || "",
              unlockAt: toLocalDateTimeInput(g.unlockAt),
              songRef: g.songRef ? (getAudioTrackById(g.songRef)?.id ?? "") : "",
              externalSongUrl: g.payload.externalSongUrl || "",
              letterTitle: g.payload.letterTitle || "رسالة من قلبي",
              letterBody: g.payload.letterBody || "",
              counterEnabled: Boolean(g.payload.counterEnabled),
              counterLabel: g.payload.counterLabel || "",
              counterDate: g.payload.counterDate ? g.payload.counterDate.slice(0, 10) : "",
              revealWord: g.payload.revealWord || "",
              scratchEnabled: Boolean(g.payload.scratchEnabled),
              scratchTitle: g.payload.scratchTitle || "",
              scratchText: g.payload.scratchText || "",
              finalEnabled: Boolean(g.payload.finalEnabled),
              finalTitle: g.payload.finalTitle || "رسالة أخيرة",
              finalMessage: g.payload.finalMessage || "",
              reasonsText: (g.payload.reasons || []).join("\n"),
              showViralFooter: g.payload.showViralFooter !== false,
              voiceNoteMediaId: g.payload.voiceNoteMediaId || null,
              voiceNotePreviewUrl: g.payload.voiceNoteMediaId
                ? mediaMap.get(g.payload.voiceNoteMediaId) || null
                : null,
              photos: (g.payload.photos || [])
                .filter((p: { mediaId: string }) => mediaMap.has(p.mediaId))
                .map((p: { mediaId: string; caption?: string; revealChar?: string }) => ({
                  mediaId: p.mediaId,
                  previewUrl: mediaMap.get(p.mediaId)!,
                  caption: p.caption || "",
                  revealChar: p.revealChar || "",
                })),
            });
          }
          setHydrated(true);
        })
        .catch(() => setHydrated(true));
      return;
    }

    try {
      const saved = window.localStorage.getItem(DRAFT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<DraftState>;
        setDraft((prev) => ({
          ...prev,
          ...parsed,
          templateId: params.get("template") ? queryTemplate : parsed.templateId || prev.templateId,
        }));
      }
    } catch {
      // ignore storage errors
    }
    setHydrated(true);
  }, [editGiftId, params, queryTemplate]);

  // Auto-save draft locally
  useEffect(() => {
    if (!hydrated || editGiftId) return;
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // ignore quota error
    }
  }, [draft, hydrated, editGiftId]);

  const requiresPaidGate =
    !editGiftId &&
    isLoggedIn &&
    !isAdmin &&
    !freePromoEligible &&
    cfg.pricing.templatePriceEgp > 0;

  const update = <K extends keyof DraftState>(key: K, value: DraftState[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const applyTemplateDefaults = (templateId: string) => {
    const tpl = getTemplateById(templateId);
    setDraft((prev) => ({
      ...prev,
      templateId: tpl.id,
      songRef: tpl.recommendedAudioId,
      counterLabel: prev.counterLabel || tpl.defaultCounterLabel,
      revealWord: prev.revealWord || tpl.defaultRevealWord,
      scratchText: prev.scratchText || tpl.defaultScratchText,
      finalMessage: prev.finalMessage || tpl.defaultFinalMessage,
    }));
  };

  const livePreviewGift: RecipientGiftView = useMemo(() => {
    const tpl = getTemplateById(draft.templateId);
    const track = getAudioTrackById(draft.songRef);
    const revealChars = Array.from(draft.revealWord.replace(/\s+/g, ""));
    const reasons = draft.reasonsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, APP_CONFIG.quotas.maxReasons);

    return {
      id: "preview",
      publicToken: "preview",
      templateId: tpl.id,
      senderGender: draft.senderGender,
      recipientGender: draft.recipientGender,
      senderName: draft.senderName.trim() || "اسمك",
      recipientName: draft.recipientName.trim() || "اسم المستلم",
      songRef: draft.songRef || null,
      songUrl: track?.src || null,
      songTitle: track?.titleAr || null,
      voiceNoteUrl: draft.voiceNotePreviewUrl,
      scratchImageUrl: null,
      isDemo: true,
      photos: draft.photos.map((p, idx) => ({
        id: p.mediaId,
        url: p.previewUrl,
        caption: p.caption,
        revealChar: p.revealChar || revealChars[idx] || "",
      })),
      payload: {
        letterTitle: draft.letterTitle || "رسالة من قلبي",
        letterBody:
          draft.letterBody.trim() ||
          "هنا هتظهر رسالتك المكتوبة بحروف تتكتب واحدة واحدة قدام الشخص اللي بتحبه…",
        counterEnabled: draft.counterEnabled && Boolean(draft.counterDate),
        counterLabel: draft.counterLabel || tpl.defaultCounterLabel,
        counterDate: draft.counterDate ? new Date(draft.counterDate).toISOString() : null,
        revealWord: draft.revealWord,
        scratchEnabled: draft.scratchEnabled,
        scratchTitle: draft.scratchTitle || "اكشط المفاجأة",
        scratchText: draft.scratchText || tpl.defaultScratchText,
        finalEnabled: draft.finalEnabled,
        finalTitle: draft.finalTitle || "رسالة أخيرة",
        finalMessage: draft.finalMessage || tpl.defaultFinalMessage,
        reasons,
        externalSongUrl: draft.externalSongUrl || null,
        showViralFooter: draft.showViralFooter,
        voiceNoteMediaId: draft.voiceNoteMediaId,
        photos: [],
      },
    };
  }, [draft]);

  const goToAuth = () => {
    router.push(`/auth?next=${encodeURIComponent(editGiftId ? `/create?edit=${editGiftId}` : "/create")}`);
  };

  const handlePublish = async () => {
    setErrorMsg(null);
    if (!draft.senderName.trim() || !draft.recipientName.trim()) {
      setStep(0);
      setErrorMsg("من فضلك اكتب اسم المرسل واسم المستلم أولاً.");
      return;
    }
    if (!draft.letterBody.trim()) {
      setStep(2);
      setErrorMsg("من فضلك اكتب الرسالة الرئيسية قبل النشر.");
      return;
    }
    if (draft.customSlug.trim() && !draft.secretWord.trim() && !editGiftId) {
      setStep(1);
      setErrorMsg("كلمة السر إلزامية عند استخدام رابط مخصص لحماية خصوصية الهدية.");
      return;
    }
    if (!isLoggedIn) {
      goToAuth();
      return;
    }

    setPublishing(true);
    try {
      const revealChars = Array.from(draft.revealWord.replace(/\s+/g, ""));
      const reasons = draft.reasonsText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, APP_CONFIG.quotas.maxReasons);

      const payload = {
        letterTitle: draft.letterTitle.trim() || "رسالة من قلبي",
        letterBody: draft.letterBody.trim(),
        counterEnabled: draft.counterEnabled && Boolean(draft.counterDate),
        counterLabel: draft.counterLabel.trim(),
        counterDate: draft.counterDate ? new Date(draft.counterDate).toISOString() : null,
        revealWord: draft.revealWord.trim(),
        scratchEnabled: draft.scratchEnabled,
        scratchTitle: draft.scratchTitle.trim(),
        scratchText: draft.scratchText.trim(),
        finalEnabled: draft.finalEnabled,
        finalTitle: draft.finalTitle.trim() || "رسالة أخيرة",
        finalMessage: draft.finalMessage.trim(),
        reasons,
        externalSongUrl: draft.externalSongUrl.trim() || null,
        showViralFooter: draft.showViralFooter,
        voiceNoteMediaId: draft.voiceNoteMediaId || null,
        photos: draft.photos.map((p, idx) => ({
          mediaId: p.mediaId,
          caption: p.caption.trim(),
          revealChar: p.revealChar || revealChars[idx] || "",
        })),
      };

      const endpoint = editGiftId ? `/api/gifts/${encodeURIComponent(editGiftId)}` : "/api/gifts";
      const method = editGiftId ? "PATCH" : "POST";

      const body = editGiftId
        ? {
            templateId: draft.templateId,
            senderGender: draft.senderGender,
            recipientGender: draft.recipientGender,
            secretWord: draft.secretWord.trim() || undefined,
            secretWordHint: draft.secretWordHint.trim() || null,
            unlockAt: draft.unlockAt ? new Date(draft.unlockAt).toISOString() : null,
            songRef: draft.songRef || null,
            status: "active",
            payload,
          }
        : {
            templateId: draft.templateId,
            senderGender: draft.senderGender,
            recipientGender: draft.recipientGender,
            senderName: draft.senderName.trim(),
            recipientName: draft.recipientName.trim(),
            customSlug: draft.customSlug.trim() || null,
            secretWord: draft.secretWord.trim() || null,
            secretWordHint: draft.secretWordHint.trim() || null,
            unlockAt: draft.unlockAt ? new Date(draft.unlockAt).toISOString() : null,
            songRef: draft.songRef || null,
            status: "active",
            payload,
          };

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        requiresPayment?: boolean;
        checkoutUrl?: string | null;
        gift?: { publicToken: string; customSlug: string | null };
      };
      if (!res.ok || !data.gift) {
        if (res.status === 401) {
          goToAuth();
          return;
        }
        setErrorMsg(data.error || "تعذّر نشر الهدية، راجع الحقول وحاول مجدداً.");
        return;
      }

      if (!editGiftId) {
        window.localStorage.removeItem(DRAFT_KEY);
      }

      if (data.requiresPayment && data.checkoutUrl) {
        router.push(data.checkoutUrl);
        return;
      }

      const slugOrToken = data.gift.customSlug || data.gift.publicToken;
      const origin = window.location.origin;
      setPublishedUrl(`${origin}/g/${slugOrToken}`);
    } catch {
      setErrorMsg("تعذّر الاتصال بالسيرفر، حاول مرة أخرى.");
    } finally {
      setPublishing(false);
    }
  };

  if (requiresPaidGate && !paidGateAccepted) {
    const usedFreeGift = initialUsedFreeQuota > 0 && isEffectiveFreePromoActive(cfg);
    return (
      <div className="mx-auto flex min-h-[72dvh] max-w-xl items-center justify-center px-4 py-10 sm:px-6">
        <section className="w-full overflow-hidden rounded-[2rem] border border-[var(--border-subtle)] bg-white shadow-xl shadow-[#18131a]/[0.06]">
          <div className="bg-gradient-to-l from-[#240B14] via-[#3A1120] to-[#240B14] px-6 py-6 text-center text-[#FDF6F0] sm:px-8">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold text-[#F0CB84]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{usedFreeGift ? "استخدمت هديتك المجانية" : "هدية رقمية جديدة"}</span>
            </span>
            <h1 className="mt-3 font-display text-2xl font-bold leading-snug text-white sm:text-3xl">
              تكلفة الهدية الجديدة {cfg.pricing.templatePriceEgp} {cfg.pricing.currencyAr}
            </h1>
            <p className="mt-1.5 text-xs text-white/80 sm:text-sm">
              دفع لمرة واحدة عند النشر فقط — بدون اشتراكات أو مصاريف مخفية
            </p>
          </div>

          <div className="space-y-5 p-6 sm:p-8">
            <ul className="space-y-3 text-xs leading-relaxed text-[var(--text-primary)] sm:text-sm">
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
                <span>
                  <strong>التصميم والمعاينة الحية مجاناً:</strong> اختر القالب وخصّص رسالتك وصورك وشاهد شكل الهدية بالكامل قبل الدفع.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
                <span>
                  <strong>الدفع عبر إنستاباي أو فودافون كاش:</strong> بقيمة{" "}
                  <strong>
                    {cfg.pricing.templatePriceEgp} {cfg.pricing.currencyAr}
                  </strong>{" "}
                  بعد انتهائك من التصميم لتفعيل رابط الهدية ورمز QR.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                  aria-hidden="true"
                />
                <span>
                  يمكنك أيضاً تعديل هديتك الحالية مجاناً في أي وقت من صفحة <strong>هداياي</strong>.
                </span>
              </li>
            </ul>

            <div className="flex flex-col gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setPaidGateAccepted(true)}
                className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent-primary)] px-6 text-sm font-bold text-white shadow-md transition-colors hover:bg-[var(--accent-primary-hover)]"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>
                  موافق، ابدأ تصميم هديتي ({cfg.pricing.templatePriceEgp} {cfg.pricing.currencyAr})
                </span>
              </button>

              <Link
                href="/dashboard"
                className="inline-flex min-h-[46px] w-full items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-6 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-muted)]"
              >
                العودة إلى هداياي
              </Link>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 pb-28 sm:px-6 sm:py-8">
      {/* Top Progress Stepper */}
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            {editGiftId ? "تعديل الهدية" : "اصنع هديتك التفاعلية"}
          </h1>
          <p className="text-xs text-[var(--text-secondary)] sm:text-sm">
            {editGiftId
              ? "يمكنك تعديل القالب والرسالة والصور والموسيقى — اسم المرسل والمستلم مقفولان بعد الإنشاء."
              : isAdmin
                ? "حساب الأدمن: إنشاء ونشر مفتوح بلا حد أقصى وبدون دفع."
                : freePromoEligible
                  ? `أول هدية مجانية لفترة محدودة (بدل ${cfg.pricing.templatePriceEgp} ${cfg.pricing.currencyAr}) — وتُحفظ مسودتك تلقائياً.`
                  : `سعر القالب ${cfg.pricing.templatePriceEgp} ${cfg.pricing.currencyAr} (فودافون كاش أو انستا باي) — المعاينة الحية مجانية.`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setPreviewOpen(true)}
          className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-white px-4 text-xs font-bold text-[var(--text-primary)] shadow-2xs lg:hidden"
        >
          <Eye className="h-4 w-4 text-[var(--accent-primary)]" />
          <span>معاينة</span>
        </button>
      </div>

      <ol className="no-scrollbar mb-6 flex gap-2 overflow-x-auto pb-1" aria-label="خطوات التصميم">
        {STEPS.map((s) => {
          const active = step === s.id;
          const done = step > s.id;
          return (
            <li key={s.id} className="shrink-0">
              <button
                type="button"
                onClick={() => setStep(s.id)}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[var(--accent-primary)] text-white"
                    : done
                      ? "bg-[var(--surface-ink)] text-white"
                      : "border border-[var(--border-subtle)] bg-white text-[var(--text-secondary)]"
                }`}
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-[11px]">
                  {done ? <Check className="h-3 w-3" /> : s.id + 1}
                </span>
                <span>{s.label}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Form Column */}
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs sm:p-7 lg:col-span-7">
          {errorMsg ? (
            <div
              role="alert"
              className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
            >
              {errorMsg}
            </div>
          ) : null}

          {step === 0 ? (
            <div className="space-y-5">
              <div>
                <p className="mb-2.5 text-sm font-semibold text-[var(--text-primary)]">اختر القالب</p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {activeTemplates.map((tpl) => {
                    const selected = draft.templateId === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => applyTemplateDefaults(tpl.id)}
                        className={`flex flex-col items-start rounded-2xl border p-3 text-start transition-all ${
                          selected
                            ? "border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/20"
                            : "border-[var(--border-subtle)] hover:border-[var(--text-secondary)]/40"
                        }`}
                      >
                        <span
                          className="relative mb-2 block aspect-[16/10] w-full overflow-hidden rounded-xl"
                          style={{ background: tpl.theme.gradientBackdrop }}
                        >
                          <img
                            src={tpl.coverImage}
                            alt={tpl.coverAltAr}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        </span>
                        <span className="font-display text-base font-bold text-[var(--text-primary)]">
                          {tpl.nameAr}
                        </span>
                        <span className="text-[11px] text-[var(--text-secondary)]">
                          {tpl.categoryLabelAr}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-semibold">
                    <span className="flex items-center justify-between gap-2">
                      <span>اسمك (المرسل)</span>
                      {editGiftId ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                          <Lock className="h-3 w-3" />
                          مقفول
                        </span>
                      ) : null}
                    </span>
                    <input
                      type="text"
                      required
                      maxLength={60}
                      disabled={Boolean(editGiftId)}
                      readOnly={Boolean(editGiftId)}
                      aria-readonly={Boolean(editGiftId)}
                      placeholder="مثلاً: عمر"
                      value={draft.senderName}
                      onChange={(e) => {
                        if (!editGiftId) update("senderName", e.target.value);
                      }}
                      className={`mt-1.5 min-h-[46px] w-full rounded-2xl border border-[var(--border-subtle)] px-4 text-sm outline-none ${
                        editGiftId
                          ? "cursor-not-allowed bg-[var(--surface-muted)]/70 text-[var(--text-secondary)]"
                          : "focus:border-[var(--accent-primary)]"
                      }`}
                    />
                  </label>

                  <label className="block text-sm font-semibold">
                    <span className="flex items-center justify-between gap-2">
                      <span>اسم المستلم</span>
                      {editGiftId ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                          <Lock className="h-3 w-3" />
                          مقفول
                        </span>
                      ) : null}
                    </span>
                    <input
                      type="text"
                      required
                      maxLength={60}
                      disabled={Boolean(editGiftId)}
                      readOnly={Boolean(editGiftId)}
                      aria-readonly={Boolean(editGiftId)}
                      placeholder="مثلاً: مريم"
                      value={draft.recipientName}
                      onChange={(e) => {
                        if (!editGiftId) update("recipientName", e.target.value);
                      }}
                      className={`mt-1.5 min-h-[46px] w-full rounded-2xl border border-[var(--border-subtle)] px-4 text-sm outline-none ${
                        editGiftId
                          ? "cursor-not-allowed bg-[var(--surface-muted)]/70 text-[var(--text-secondary)]"
                          : "focus:border-[var(--accent-primary)]"
                      }`}
                    />
                  </label>
                </div>

                {editGiftId ? (
                  <p className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                    <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
                    <span>لا يمكن تعديل اسم المرسل أو اسم المستلم بعد إنشاء الهدية.</span>
                  </p>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <span className="mb-1.5 block text-sm font-semibold text-[var(--text-primary)]">
                    صيغة المرسل
                  </span>
                  <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="صيغة المرسل">
                    {(
                      [
                        { value: "male", label: "مذكر" },
                        { value: "female", label: "مؤنث" },
                        { value: "neutral", label: "عائلة" },
                      ] as const
                    ).map((opt) => {
                      const active = draft.senderGender === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => update("senderGender", opt.value)}
                          className={`min-h-[44px] rounded-2xl border px-2 text-xs font-semibold transition-all ${
                            active
                              ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white shadow-xs"
                              : "border-[var(--border-subtle)] bg-white text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <CustomSelect
                  label="صيغة المخاطب (لضبط ـي / ـك تلقائياً)"
                  value={draft.recipientGender}
                  onChange={(val) => update("recipientGender", val as RecipientGender)}
                  options={[
                    { value: "female", label: "مؤنث", description: "لكِ / افتحي" },
                    { value: "male", label: "مذكر", description: "لكَ / افتح" },
                    { value: "neutral", label: "محايد", description: "لك" },
                    { value: "plural", label: "جمع / عائلة", description: "لكم / افتحوا" },
                  ]}
                />
              </div>
            </div>
          ) : null}

          {step === 1 ? (
            <div className="space-y-5">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)]/45 p-4 text-xs leading-relaxed text-[var(--text-secondary)]">
                <Lock className="mb-1 inline-block h-4 w-4 text-[var(--accent-primary)]" /> حماية كلمة السر والكبسولة الزمنية تُنفّذ بالكامل على السيرفر — لا يصل أي نص أو صورة لجهاز المستلم قبل اجتيازها.
              </div>

              <label className="block text-sm font-semibold">
                كلمة السر {editGiftId ? "(اتركها فارغة لإبقاء الحالية)" : "(اختياري — إلزامية مع الرابط المخصص)"}
                <input
                  type="text"
                  maxLength={60}
                  placeholder="مثلاً: أول قهوة / اسم الدلع"
                  value={draft.secretWord}
                  onChange={(e) => update("secretWord", e.target.value)}
                  className="mt-1.5 min-h-[46px] w-full rounded-2xl border border-[var(--border-subtle)] px-4 text-sm outline-none focus:border-[var(--accent-primary)]"
                />
              </label>

              <label className="block text-sm font-semibold">
                تلميح كلمة السر (اختياري)
                <input
                  type="text"
                  maxLength={140}
                  placeholder="مثلاً: المكان اللي اتقابلنا فيه أول مرة"
                  value={draft.secretWordHint}
                  onChange={(e) => update("secretWordHint", e.target.value)}
                  className="mt-1.5 min-h-[46px] w-full rounded-2xl border border-[var(--border-subtle)] px-4 text-sm outline-none focus:border-[var(--accent-primary)]"
                />
              </label>

              {!editGiftId ? (
                <label className="block text-sm font-semibold">
                  رابط مخصص بالإنجليزي (اختياري)
                  <div className="mt-1.5 flex items-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)]/40 px-3" dir="ltr">
                    <span className="text-xs text-[var(--text-secondary)]">/g/</span>
                    <input
                      type="text"
                      maxLength={40}
                      placeholder="omar-and-mariam"
                      value={draft.customSlug}
                      onChange={(e) => update("customSlug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                      className="min-h-[46px] flex-1 bg-transparent px-2 text-sm font-mono outline-none"
                    />
                  </div>
                  <span className="mt-1 block text-xs font-normal text-[var(--text-secondary)]">
                    اتركه فارغاً لتوليد رابط خاص عشوائي غير قابل للتخمين.
                  </span>
                </label>
              ) : null}

              <ArabicDatePicker
                label="كبسولة زمنية — لا تُفتح قبل هذا الموعد (اختياري)"
                mode="datetime"
                quickPresets="future"
                placeholder="اختر تاريخ ووقت فتح الهدية…"
                value={draft.unlockAt}
                onChange={(val) => update("unlockAt", val)}
              />
            </div>
          ) : null}

          {step === 2 ? (
            <div className="space-y-5">
              <label className="block text-sm font-semibold">
                عنوان الرسالة
                <input
                  type="text"
                  maxLength={120}
                  value={draft.letterTitle}
                  onChange={(e) => update("letterTitle", e.target.value)}
                  className="mt-1.5 min-h-[46px] w-full rounded-2xl border border-[var(--border-subtle)] px-4 text-sm outline-none focus:border-[var(--accent-primary)]"
                />
              </label>

              <label className="block text-sm font-semibold">
                الرسالة الرئيسية
                <textarea
                  rows={6}
                  maxLength={4000}
                  placeholder="اكتب كل اللي في قلبك هنا — هتظهر بحركة كتابة حية بعد فتح الظرف…"
                  value={draft.letterBody}
                  onChange={(e) => update("letterBody", e.target.value)}
                  className="mt-1.5 w-full rounded-2xl border border-[var(--border-subtle)] p-4 text-sm leading-relaxed outline-none focus:border-[var(--accent-primary)]"
                />
              </label>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)]/40 p-4">
                <label className="flex items-center gap-2 text-sm font-semibold">
                  <input
                    type="checkbox"
                    checked={draft.counterEnabled}
                    onChange={(e) => update("counterEnabled", e.target.checked)}
                    className="h-4 w-4 accent-[var(--accent-primary)]"
                  />
                  <span>إضافة عدّاد مباشر (أو عدّ تنازلي لتاريخ قادم)</span>
                </label>

                {draft.counterEnabled ? (
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      placeholder="عنوان العداد"
                      maxLength={120}
                      value={draft.counterLabel}
                      onChange={(e) => update("counterLabel", e.target.value)}
                      className="min-h-[42px] rounded-xl border border-[var(--border-subtle)] bg-white px-3 text-sm outline-none"
                    />
                    <ArabicDatePicker
                      mode="date"
                      placeholder="تاريخ المناسبة…"
                      allowClear={false}
                      value={draft.counterDate}
                      onChange={(val) => update("counterDate", val)}
                    />
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="space-y-5">
              {!editGiftId && isLoggedIn && !isAdmin && !freePromoEligible ? (
                <div
                  role="note"
                  className="rounded-2xl border border-amber-300 bg-amber-50/90 p-4 text-xs leading-relaxed text-amber-950"
                >
                  <p className="font-bold">
                    تنبيه قبل رفع الصور أو الصوت: لقد استخدمت هديتك المجانية الأولى بالفعل.
                  </p>
                  <p className="mt-1 text-amber-900">
                    تفعيل هذه الهدية الإضافية يتطلب تحويل{" "}
                    <strong className="tabular-nums">
                      {cfg.pricing.templatePriceEgp} {cfg.pricing.currencyAr}
                    </strong>{" "}
                    (فودافون كاش أو إنستاباي) بعد الإنشاء — وتُحذف الهدايا غير المدفوعة وملفاتها تلقائياً
                    بعد {cfg.quotas.abandonedPendingCleanupHours} ساعات.
                  </p>
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <CustomSelect
                  label="الموسيقى الخلفية (مرخّصة ومدمجة)"
                  value={draft.songRef}
                  onChange={(val) => update("songRef", val)}
                  options={[
                    { value: "", label: "بدون موسيقى خلفية" },
                    ...AUDIO_LIBRARY.map((track) => ({
                      value: track.id,
                      label: track.titleAr,
                      description: track.moodAr,
                    })),
                  ]}
                />

                <label className="block text-sm font-semibold">
                  رابط أغنية من يوتيوب أو سبوتيفاي (اختياري — تشتغل داخل الهدية)
                  <input
                    type="url"
                    dir="ltr"
                    placeholder="https://youtu.be/... أو https://open.spotify.com/track/..."
                    value={draft.externalSongUrl}
                    onChange={(e) => update("externalSongUrl", e.target.value)}
                    className="mt-1.5 min-h-[46px] w-full rounded-2xl border border-[var(--border-subtle)] px-4 text-sm outline-none focus:border-[var(--accent-primary)]"
                  />
                  <span className="mt-1 block text-[11px] font-normal text-[var(--text-secondary)]">
                    يدعم روابط يوتيوب (عادي / موبايل / Shorts) وسبوتيفاي وأنغامي.
                  </span>
                </label>
              </div>

              {/* Inline Preview of Selected Built-in Track */}
              {draft.songRef && getAudioTrackById(draft.songRef) ? (
                <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)]/45 p-4">
                  <div className="flex items-center gap-1.5">
                    <Music className="h-4 w-4 text-[var(--accent-primary)]" />
                    <p className="text-xs font-bold text-[var(--text-primary)]">
                      معاينة المقطوعة المختارة: {getAudioTrackById(draft.songRef)?.titleAr}
                    </p>
                  </div>
                  <audio
                    key={draft.songRef}
                    src={getAudioTrackById(draft.songRef)?.src}
                    controls
                    preload="none"
                    className="h-10 w-full"
                  />
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    مقطوعة محلية مدمجة في الموقع — تشتغل تلقائياً فور فتح الظرف بدون إعلانات أو روابط خارجية.
                  </p>
                </div>
              ) : null}

              <VoiceRecorder
                isLoggedIn={isLoggedIn}
                uploadedMediaId={draft.voiceNoteMediaId}
                uploadedPreviewUrl={draft.voiceNotePreviewUrl}
                maxDurationSec={cfg.quotas.maxVoiceDurationSec}
                onUploaded={(id, url) =>
                  setDraft((prev) => ({
                    ...prev,
                    voiceNoteMediaId: id,
                    voiceNotePreviewUrl: url,
                  }))
                }
                onClear={() =>
                  setDraft((prev) => ({
                    ...prev,
                    voiceNoteMediaId: null,
                    voiceNotePreviewUrl: null,
                  }))
                }
                onRequireAuth={goToAuth}
              />

              <label className="block text-sm font-semibold">
                كلمة كشف الحروف فوق الصور (اختياري، حتى 8 أحرف)
                <input
                  type="text"
                  maxLength={APP_CONFIG.quotas.maxRevealWordChars}
                  placeholder="مثلاً: بحبك"
                  value={draft.revealWord}
                  onChange={(e) => update("revealWord", e.target.value)}
                  className="mt-1.5 min-h-[46px] w-full rounded-2xl border border-[var(--border-subtle)] px-4 text-sm outline-none"
                />
              </label>

              <ImageUploader
                isLoggedIn={isLoggedIn}
                photos={draft.photos}
                maxPhotos={cfg.quotas.maxPhotosPerGift}
                onChange={(next) => update("photos", next)}
                onRequireAuth={goToAuth}
              />
            </div>
          ) : null}

          {step === 4 ? (
            <div className="space-y-5">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)]/40 p-4">
                <label className="flex items-center gap-2 text-sm font-semibold">
                  <input
                    type="checkbox"
                    checked={draft.scratchEnabled}
                    onChange={(e) => update("scratchEnabled", e.target.checked)}
                    className="h-4 w-4 accent-[var(--accent-primary)]"
                  />
                  <span>كارت الخدش (Scratch Card) لمفاجأة أو وعد</span>
                </label>
                {draft.scratchEnabled ? (
                  <div className="mt-3 space-y-2.5">
                    <input
                      type="text"
                      placeholder="عنوان البطاقة"
                      value={draft.scratchTitle}
                      onChange={(e) => update("scratchTitle", e.target.value)}
                      className="min-h-[42px] w-full rounded-xl border border-[var(--border-subtle)] bg-white px-3 text-sm outline-none"
                    />
                    <textarea
                      rows={2}
                      maxLength={400}
                      placeholder="النص المخفي تحت الكارت…"
                      value={draft.scratchText}
                      onChange={(e) => update("scratchText", e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-white p-3 text-sm outline-none"
                    />
                  </div>
                ) : null}
              </div>

              <label className="block text-sm font-semibold">
                الرسالة الأخيرة (تظهر مع القلوب المتطايرة)
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={draft.finalMessage}
                  onChange={(e) => update("finalMessage", e.target.value)}
                  className="mt-1.5 w-full rounded-2xl border border-[var(--border-subtle)] p-4 text-sm outline-none focus:border-[var(--accent-primary)]"
                />
              </label>

              <label className="block text-sm font-semibold">
                قائمة الأسباب (كل سبب في سطر منفصل، حتى 100 سبب)
                <textarea
                  rows={4}
                  value={draft.reasonsText}
                  onChange={(e) => update("reasonsText", e.target.value)}
                  placeholder={"ضحكتك اللي بتنوّر اليوم\nإنك بتسمعيني دايماً"}
                  className="mt-1.5 w-full rounded-2xl border border-[var(--border-subtle)] p-4 text-sm leading-relaxed outline-none focus:border-[var(--accent-primary)]"
                />
              </label>

              {!isLoggedIn ? (
                <div className="rounded-2xl border border-[var(--accent-gold)]/50 bg-[#FDF8EC] p-4 text-xs leading-relaxed text-[#5C4115]">
                  عند الضغط على نشر سيُطلب منك تسجيل دخول خفيف بالإيميل لحفظ هديتك وإتاحة تعديلها أو حذفها لاحقاً. مسودتك محفوظة ولن تضيع!
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Step Navigation */}
          <div className="mt-8 flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-5">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="inline-flex min-h-[46px] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-5 text-sm font-semibold text-[var(--text-primary)] disabled:opacity-40"
            >
              <ArrowRight className="h-4 w-4" />
              <span>السابق</span>
            </button>

            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
                className="inline-flex min-h-[46px] items-center gap-1.5 rounded-full bg-[var(--surface-ink)] px-6 text-sm font-semibold text-white hover:opacity-90"
              >
                <span>التالي</span>
                <ArrowLeft className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={publishing}
                onClick={handlePublish}
                className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full bg-[var(--accent-primary)] px-4 text-center text-xs font-bold text-white shadow-lg hover:bg-[var(--accent-primary-hover)] disabled:opacity-60 sm:flex-none sm:px-7 sm:text-sm"
              >
                <Sparkles className="h-4 w-4" />
                <span>
                  {publishing
                    ? "جاري الحفظ…"
                    : editGiftId
                      ? "حفظ التعديلات"
                      : isAdmin
                        ? "انشر الهدية مباشرة (أدمن)"
                        : freePromoEligible
                          ? `انشر هديتك مجاناً (بدل ${cfg.pricing.templatePriceEgp} ${cfg.pricing.currencyAr})`
                          : `متابعة للدفع (${cfg.pricing.templatePriceEgp} ${cfg.pricing.currencyAr})`}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Sticky Live Preview Column (Desktop) */}
        <aside className="hidden lg:col-span-5 lg:block">
          <div className="sticky top-20 overflow-hidden rounded-[2rem] border border-[var(--border-subtle)] bg-[var(--surface-ink)] p-2 shadow-2xl">
            <div className="mb-2 flex items-center justify-between px-3 pt-1 text-[11px] text-white/75">
              <span>معاينة حيّة</span>
              {draft.secretWord.trim() ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                  <Lock className="h-3 w-3" />
                  مقفولة بكلمة سر عند الفتح
                </span>
              ) : (
                <span>موبايل 360px</span>
              )}
            </div>
            <div className="h-[620px] overflow-y-auto rounded-[1.5rem]">
              <GiftExperience gift={livePreviewGift} previewMode />
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile Live Preview Sheet */}
      {previewOpen ? (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-black/75 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="المعاينة الحية للهدية"
        >
          <div className="flex items-center justify-between bg-[var(--surface-ink)] px-4 py-3 text-white">
            <span className="text-sm font-semibold">معاينة حيّة للهدية</span>
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15"
              aria-label="إغلاق المعاينة"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            <GiftExperience gift={livePreviewGift} previewMode />
          </div>
        </div>
      ) : null}

      <QrModal
        open={Boolean(publishedUrl)}
        onClose={() => {
          setPublishedUrl(null);
          router.push("/dashboard");
        }}
        url={publishedUrl || ""}
        title="تم نشر هديتك بنجاح! 🎉"
        recipientName={draft.recipientName}
      />
    </div>
  );
}
