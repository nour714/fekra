"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Flag, Heart, Sparkles } from "lucide-react";
import { APP_CONFIG } from "@/lib/config";
import { getGenderedCopy } from "@/lib/copy-gender";
import type { RecipientGiftView } from "@/lib/db/types";
import { getTemplateById } from "@/lib/templates";
import { CustomSelect } from "../ui/CustomSelect";
import { AudioPlayer } from "./AudioPlayer";
import { ExternalSongCard } from "./ExternalSongCard";
import { FinalMessageOverlay } from "./FinalMessageOverlay";
import { GiftCardMotion } from "./GiftCardMotion";
import { LiveCounter } from "./LiveCounter";
import { NewYearBackdrop } from "./NewYearBackdrop";
import { NewYearEnvelope } from "./NewYearEnvelope";
import { ParticleField } from "./ParticleField";
import { PhotoGallery } from "./PhotoGallery";
import { ScratchCard } from "./ScratchCard";
import { TypewriterLetter } from "./TypewriterLetter";
import { WaxEnvelope } from "./WaxEnvelope";

interface GiftExperienceProps {
  gift: RecipientGiftView;
  previewMode?: boolean;
  isFreePromoActive?: boolean;
}

export function GiftExperience({
  gift,
  previewMode = false,
  isFreePromoActive = false,
}: GiftExperienceProps) {
  const template = getTemplateById(gift.templateId);
  const theme = template.theme;
  const copy = getGenderedCopy(gift.senderGender, gift.recipientGender);
  const isNewYear = template.id === "new-year-spark";
  const giftVariant = isNewYear ? "newyear" : "default";

  const [opened, setOpened] = useState(false);
  const [burstSignal, setBurstSignal] = useState(0);
  const [audioAutoStart, setAudioAutoStart] = useState(false);
  const [finalOpen, setFinalOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("inappropriate");
  const [reportNote, setReportNote] = useState("");
  const [reportSent, setReportSent] = useState(false);

  const songAudioRef = useRef<HTMLAudioElement | null>(null);
  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);
  const openTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const songEl = songAudioRef.current;
    const voiceEl = voiceAudioRef.current;
    return () => {
      if (openTimerRef.current !== null) {
        window.clearTimeout(openTimerRef.current);
      }
      songEl?.pause();
      voiceEl?.pause();
    };
  }, []);

  const handleOpenEnvelope = () => {
    setAudioAutoStart(true);
    // Start playback synchronously inside the envelope-tap gesture so mobile
    // browsers (iOS Safari / Android Chrome) allow autoplay with sound.
    // Prioritize the sender's custom uploaded/extracted audio over the default background track.
    const primaryAudio =
      gift.voiceNoteUrl && voiceAudioRef.current
        ? voiceAudioRef.current
        : gift.songUrl && songAudioRef.current
          ? songAudioRef.current
          : null;

    if (primaryAudio) {
      if (primaryAudio === voiceAudioRef.current) {
        songAudioRef.current?.pause();
      } else {
        voiceAudioRef.current?.pause();
      }
      const playPromise = primaryAudio.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
          // Browser blocked autoplay — AudioPlayer will stay in tap-to-play state
        });
      }
    }
    if (isNewYear) {
      setBurstSignal((n) => n + 1);
    }
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
    }
    openTimerRef.current = window.setTimeout(
      () => setOpened(true),
      isNewYear ? 920 : 620
    );
  };

  const submitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        giftToken: gift.publicToken,
        reason: reportReason,
        note: reportNote,
      }),
    });
    if (res.ok) {
      setReportSent(true);
      setTimeout(() => {
        setReportOpen(false);
        setReportSent(false);
        setReportNote("");
      }, 1600);
    }
  };

  return (
    <div
      className="relative min-h-[100dvh] w-full overflow-x-hidden"
      style={{ background: theme.gradientBackdrop, color: theme.text }}
    >
      {gift.voiceNoteUrl ? (
        <audio
          ref={voiceAudioRef}
          src={gift.voiceNoteUrl}
          preload="auto"
          playsInline
          aria-hidden="true"
          className="hidden"
        />
      ) : null}

      {gift.songUrl ? (
        <audio
          ref={songAudioRef}
          src={gift.songUrl}
          preload="auto"
          loop
          playsInline
          aria-hidden="true"
          className="hidden"
        />
      ) : null}

      {isNewYear ? (
        <NewYearBackdrop
          contained={previewMode}
          burstSignal={burstSignal}
          hasTopBanner={gift.isDemo && !previewMode}
        />
      ) : (
        <ParticleField style={theme.particleStyle} color={theme.accent} />
      )}

      {/* Always keep demo banner subtle at top when viewing /demo */}
      {gift.isDemo && !previewMode ? (
        <div
          className="relative z-20 flex flex-wrap items-center justify-center gap-3 border-b px-4 py-2.5 text-xs backdrop-blur-md"
          style={{
            backgroundColor: theme.bg + "d9",
            borderColor: theme.surfaceBorder,
          }}
        >
          <span>هذه معاينة حيّة لقالب «{template.nameAr}»</span>
          <Link
            href={`/create?template=${template.id}`}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-full px-4 font-bold"
            style={{ backgroundColor: theme.accent, color: theme.accentText }}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isFreePromoActive ? "خصّص هذا القالب مجاناً" : "خصّص هذا القالب"}</span>
          </Link>
        </div>
      ) : null}

      <main
        id="main-content"
        className={`relative z-10 mx-auto w-full max-w-2xl px-4 ${
          opened
            ? isNewYear
              ? "pb-12 pt-14 sm:pb-16 sm:pt-16"
              : "py-10 sm:py-14"
            : `flex min-h-[calc(100dvh-48px)] items-center justify-center ${
                isNewYear ? "pb-12 pt-16 sm:py-14" : "py-12"
              }`
        }`}
      >
        {!opened ? (
          isNewYear ? (
            <NewYearEnvelope
              theme={theme}
              senderName={gift.senderName}
              recipientName={gift.recipientName}
              greetingLine={copy.envelopeGreeting(gift.recipientName)}
              tapLabel={copy.tapToOpen}
              onOpen={handleOpenEnvelope}
              compact={previewMode}
            />
          ) : (
            <WaxEnvelope
              theme={theme}
              senderName={gift.senderName}
              recipientName={gift.recipientName}
              greetingLine={copy.envelopeGreeting(gift.recipientName)}
              tapLabel={copy.tapToOpen}
              onOpen={handleOpenEnvelope}
              compact={previewMode}
            />
          )
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-7 sm:space-y-9"
          >
            <motion.header
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className={`space-y-2 text-center ${isNewYear ? "pt-6 sm:pt-8" : ""}`}
            >
              {isNewYear ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.55 }}
                  className="mb-1 inline-flex items-center gap-2.5"
                >
                  <span
                    className="h-px w-8 opacity-65"
                    style={{
                      background: `linear-gradient(90deg, transparent, ${theme.accent})`,
                    }}
                    aria-hidden="true"
                  />
                  <span
                    dir="ltr"
                    className="ny-gold-text tabular-nums font-display text-3xl font-bold tracking-[0.22em] sm:text-4xl"
                  >
                    2027
                  </span>
                  <span
                    className="h-px w-8 opacity-65"
                    style={{
                      background: `linear-gradient(270deg, transparent, ${theme.accent})`,
                    }}
                    aria-hidden="true"
                  />
                </motion.div>
              ) : null}
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08, duration: 0.5 }}
                className="font-script text-xl"
                style={{ color: theme.accent }}
              >
                {copy.forYouHeading}
              </motion.p>
              <motion.h1
                initial={{ opacity: 0, scale: 0.93 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.16, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="font-display text-3xl font-bold sm:text-5xl"
              >
                {gift.recipientName}
              </motion.h1>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.24, duration: 0.5 }}
                className="text-sm"
                style={{ color: theme.textMuted }}
              >
                {copy.sentWith(gift.senderName)}
              </motion.p>
              <motion.span
                initial={{ scaleX: 0, opacity: 0 }}
                animate={{ scaleX: 1, opacity: 0.6 }}
                transition={{ delay: 0.3, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="mx-auto mt-3 block h-px w-24 origin-center"
                style={{ backgroundColor: theme.accent }}
                aria-hidden="true"
              />
            </motion.header>

            <GiftCardMotion immediate delay={0.12} tilt={isNewYear ? 0 : -0.6}>
              <TypewriterLetter
                title={gift.payload.letterTitle || copy.typewriterTitle}
                body={gift.payload.letterBody}
                senderName={gift.senderName}
                readAllLabel={copy.readAllLabel}
                theme={theme}
                variant={giftVariant}
              />
            </GiftCardMotion>

            {gift.payload.counterEnabled && gift.payload.counterDate ? (
              <GiftCardMotion delay={0.05}>
                <LiveCounter
                  dateIso={gift.payload.counterDate}
                  label={gift.payload.counterLabel}
                  theme={theme}
                  variant={giftVariant}
                  onZeroReached={isNewYear ? () => setBurstSignal((n) => n + 1) : undefined}
                />
              </GiftCardMotion>
            ) : null}

            {gift.voiceNoteUrl ? (
              <GiftCardMotion delay={0.06}>
                <AudioPlayer
                  src={gift.voiceNoteUrl}
                  title={copy.voiceNoteLabel}
                  subtitle={`مرفقة من ${gift.senderName}`}
                  kind="voice"
                  theme={theme}
                  variant={giftVariant}
                  externalAudioRef={voiceAudioRef}
                  autoStartTrigger={audioAutoStart}
                  onPlayStart={() => {
                    songAudioRef.current?.pause();
                  }}
                />
              </GiftCardMotion>
            ) : null}

            {gift.songUrl ? (
              <GiftCardMotion delay={0.08}>
                <AudioPlayer
                  src={gift.songUrl}
                  title={gift.songTitle || "أغنيتنا"}
                  subtitle="مقطوعة مرفقة مع هديتك"
                  kind="song"
                  theme={theme}
                  variant={giftVariant}
                  externalAudioRef={songAudioRef}
                  autoStartTrigger={audioAutoStart && !gift.voiceNoteUrl}
                  onPlayStart={() => {
                    voiceAudioRef.current?.pause();
                  }}
                />
              </GiftCardMotion>
            ) : null}

            {gift.payload.externalSongUrl ? (
              <GiftCardMotion delay={0.08}>
                <ExternalSongCard
                  url={gift.payload.externalSongUrl}
                  theme={theme}
                  variant={giftVariant}
                  autoPlay={audioAutoStart && !gift.voiceNoteUrl && !gift.songUrl}
                />
              </GiftCardMotion>
            ) : null}

            {gift.photos.length > 0 ? (
              <GiftCardMotion delay={0.06} interactiveHover={false}>
                <PhotoGallery
                  photos={gift.photos}
                  title={copy.galleryTitle}
                  revealWord={gift.payload.revealWord}
                  theme={theme}
                  variant={giftVariant}
                />
              </GiftCardMotion>
            ) : null}

            {gift.payload.scratchEnabled && (gift.payload.scratchText || gift.scratchImageUrl) ? (
              <GiftCardMotion delay={0.06}>
                <ScratchCard
                  title={gift.payload.scratchTitle || copy.scratchTitle}
                  hint={copy.scratchHint}
                  revealAria={copy.scratchRevealAria}
                  secretText={gift.payload.scratchText}
                  secretImageUrl={gift.scratchImageUrl}
                  theme={theme}
                  variant={giftVariant}
                  onReveal={isNewYear ? () => setBurstSignal((n) => n + 1) : undefined}
                />
              </GiftCardMotion>
            ) : null}

            {gift.payload.finalEnabled && gift.payload.finalMessage ? (
              <GiftCardMotion delay={0.06} interactiveHover={false} className="pt-2 text-center">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.04, y: -2 }}
                  whileTap={{ scale: 0.96 }}
                  transition={{ type: "spring", stiffness: 360, damping: 20 }}
                  onClick={() => setFinalOpen(true)}
                  className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-full px-9 text-base font-bold shadow-xl"
                  style={{
                    backgroundColor: theme.sealColor,
                    color: "#FFF7EB",
                    border: `2px solid ${theme.sealRim}`,
                    boxShadow: isNewYear
                      ? "0 16px 38px -8px rgba(159, 25, 48, 0.65), 0 0 24px rgba(243, 211, 126, 0.28)"
                      : undefined,
                  }}
                >
                  {isNewYear ? (
                    <Sparkles className="h-5 w-5 text-[#F3D37E]" aria-hidden="true" />
                  ) : (
                    <Heart className="h-5 w-5 fill-current" aria-hidden="true" />
                  )}
                  <span>{gift.payload.finalTitle || copy.finalButtonLabel}</span>
                </motion.button>
              </GiftCardMotion>
            ) : null}

            {/* Viral Loop Footer */}
            {gift.payload.showViralFooter !== false && !previewMode ? (
              <footer
                className={`mt-12 rounded-3xl border px-5 py-5 text-center backdrop-blur-md ${
                  isNewYear ? "shadow-2xl" : ""
                }`}
                style={
                  isNewYear
                    ? {
                        background:
                          "linear-gradient(165deg, rgba(17, 32, 58, 0.86) 0%, rgba(9, 17, 34, 0.92) 100%)",
                        borderColor: "rgba(240, 204, 118, 0.34)",
                      }
                    : {
                        backgroundColor: theme.surface + "cc",
                        borderColor: theme.surfaceBorder,
                      }
                }
              >
                <p className="text-xs sm:text-sm" style={{ color: theme.textMuted }}>
                  صُنعت بكل حب عبر{" "}
                  <strong className="font-display text-base" style={{ color: theme.text }}>
                    {APP_CONFIG.brandNameAr}
                  </strong>
                </p>
                <Link
                  href="/create?utm_source=gift_footer&utm_medium=referral"
                  className="mt-3 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full px-5 text-xs font-bold shadow-sm transition-opacity hover:opacity-90"
                  style={{ backgroundColor: theme.accent, color: theme.accentText }}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {isFreePromoActive ? "اصنع هديتك التفاعلية مجاناً" : "اصنع هديتك التفاعلية الآن"}
                  </span>
                </Link>
              </footer>
            ) : null}

            {!gift.isDemo && !previewMode ? (
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => setReportOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs opacity-60 hover:opacity-100"
                  style={{ color: theme.textMuted }}
                >
                  <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>إبلاغ عن محتوى</span>
                </button>
              </div>
            ) : null}
          </motion.div>
        )}
      </main>

      <FinalMessageOverlay
        open={finalOpen}
        onClose={() => setFinalOpen(false)}
        title={gift.payload.finalTitle || copy.finalButtonLabel}
        message={gift.payload.finalMessage}
        reasons={gift.payload.reasons || []}
        reasonsTitle={copy.reasonsTitle(gift.payload.reasons?.length || 0)}
        showViralCta={gift.payload.showViralFooter !== false && !previewMode}
        isFreePromoActive={isFreePromoActive}
        theme={theme}
        variant={giftVariant}
      />

      {reportOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="إبلاغ عن محتوى"
          onClick={() => setReportOpen(false)}
        >
          <form
            onSubmit={submitReport}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-white p-6 text-[#18131A] shadow-2xl"
          >
            <h3 className="font-display text-2xl font-bold">إبلاغ عن محتوى</h3>
            {reportSent ? (
              <p className="mt-4 text-sm font-medium text-emerald-700">تم استلام بلاغك وسنراجعه فوراً. شكراً لك.</p>
            ) : (
              <>
                <div className="mt-4">
                  <CustomSelect
                    label="سبب البلاغ"
                    value={reportReason}
                    onChange={setReportReason}
                    options={[
                      { value: "inappropriate", label: "محتوى غير لائق" },
                      { value: "harassment", label: "إزعاج أو مضايقة" },
                      { value: "privacy", label: "انتهاك خصوصية" },
                      { value: "spam", label: "رسالة مزعجة" },
                      { value: "other", label: "سبب آخر" },
                    ]}
                  />
                </div>
                <label className="mt-3 block text-sm font-medium">
                  ملاحظة إضافية (اختياري)
                  <textarea
                    value={reportNote}
                    onChange={(e) => setReportNote(e.target.value)}
                    rows={3}
                    maxLength={500}
                    className="mt-1.5 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
                  />
                </label>
                <div className="mt-4 flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 rounded-xl bg-[#8E1F3F] py-2.5 text-sm font-semibold text-white"
                  >
                    إرسال البلاغ
                  </button>
                  <button
                    type="button"
                    onClick={() => setReportOpen(false)}
                    className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm"
                  >
                    إلغاء
                  </button>
                </div>
              </>
            )}
          </form>
        </div>
      ) : null}
    </div>
  );
}
