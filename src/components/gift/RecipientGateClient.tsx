"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Clock, Eye, EyeOff, Lock, Sparkles } from "lucide-react";
import { APP_CONFIG } from "@/lib/config";
import { getGenderedCopy, type RecipientGender, type SenderGender } from "@/lib/copy-gender";
import type { RecipientGiftView } from "@/lib/db/types";
import { getTemplateById } from "@/lib/templates";
import { GiftExperience } from "./GiftExperience";
import { LiveCounter } from "./LiveCounter";
import { NewYearBackdrop } from "./NewYearBackdrop";
import { ParticleField } from "./ParticleField";

interface GateState {
  status: string;
  templateId: string;
  senderGender: SenderGender;
  recipientGender: RecipientGender;
  isCapsuleLocked: boolean;
  unlockAt: string | null;
  hasSecretWord: boolean;
  secretWordHint: string | null;
  isUnlocked: boolean;
  isOwnerPreview?: boolean;
}

export function RecipientGateClient({
  token,
  isFreePromoActive = false,
}: {
  token: string;
  isFreePromoActive?: boolean;
}) {
  const [loading, setLoading] = useState(true);
  const [state, setState] = useState<GateState | null>(null);
  const [gift, setGift] = useState<RecipientGiftView | null>(null);
  const [secretInput, setSecretInput] = useState("");
  const [showSecret, setShowSecret] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shakeCount, setShakeCount] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const loadPayload = useCallback(async () => {
    const res = await fetch(`/api/g/${encodeURIComponent(token)}/payload`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = (await res.json()) as { gift: RecipientGiftView };
      setGift(data.gift);
      return true;
    }
    return false;
  }, [token]);

  const loadState = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/g/${encodeURIComponent(token)}/state`, {
        cache: "no-store",
      });
      if (!res.ok) {
        setState(null);
        setLoading(false);
        return;
      }
      const data = (await res.json()) as GateState & { gift?: RecipientGiftView };
      setState(data);
      if (data.isUnlocked) {
        if (data.gift) {
          setGift(data.gift);
        } else {
          await loadPayload();
        }
      }
    } catch {
      setErrorMsg("تعذّر تحميل الهدية، تأكد من اتصالك بالإنترنت");
    } finally {
      setLoading(false);
    }
  }, [token, loadPayload]);

  useEffect(() => {
    loadState();
  }, [loadState]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!secretInput.trim() || submitting) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/g/${encodeURIComponent(token)}/unlock`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secretWord: secretInput.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        gift?: RecipientGiftView;
      };
      if (!res.ok) {
        const fallbackMsg =
          res.status >= 500
            ? "حدث خطأ مؤقت في السيرفر، حاول مرة أخرى"
            : "كلمة السر غير صحيحة";
        setErrorMsg(data.error || fallbackMsg);
        setShakeCount((c) => c + 1);
        return;
      }
      if (data.gift) {
        setGift(data.gift);
        return;
      }
      const ok = await loadPayload();
      if (!ok) {
        setErrorMsg("تعذّر فتح الهدية، أعد المحاولة");
      }
    } catch {
      setErrorMsg("حدث خطأ في الاتصال، حاول مرة أخرى");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#1D090F] text-[#FDF6F0]">
        <div className="flex flex-col items-center gap-3">
          <span className="h-9 w-9 animate-spin rounded-full border-2 border-[#D9B16C] border-t-transparent" />
          <p className="text-sm opacity-80">جاري تجهيز هديتك…</p>
        </div>
      </div>
    );
  }

  if (gift) {
    return <GiftExperience gift={gift} isFreePromoActive={isFreePromoActive} />;
  }

  if (!state) {
    return (
      <main
        id="main-content"
        className="flex min-h-[100dvh] flex-col items-center justify-center bg-[var(--surface-canvas)] px-4 text-center"
      >
        <div className="max-w-md rounded-3xl border border-[var(--border-subtle)] bg-white p-8 shadow-sm">
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
            الهدية غير متاحة حالياً
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
            {isFreePromoActive
              ? "ربما تم حذف الرابط أو إيقافه أو أنه غير صحيح. يمكنك إنشاء هديتك التفاعلية الخاصة مجاناً."
              : "ربما تم حذف الرابط أو إيقافه أو أنه غير صحيح. يمكنك إنشاء هديتك التفاعلية الخاصة الآن."}
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-full bg-[var(--accent-primary)] px-6 text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>العودة إلى {APP_CONFIG.brandNameAr}</span>
          </Link>
        </div>
      </main>
    );
  }

  const template = getTemplateById(state.templateId);
  const theme = template.theme;
  const copy = getGenderedCopy(state.senderGender, state.recipientGender);
  const isNewYear = template.id === "new-year-spark";

  // Time Capsule Locked Screen
  if (state.isCapsuleLocked && state.unlockAt) {
    return (
      <main
        id="main-content"
        className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden px-4 py-12"
        style={{ background: theme.gradientBackdrop, color: theme.text }}
      >
        {isNewYear ? (
          <NewYearBackdrop />
        ) : (
          <ParticleField style={theme.particleStyle} color={theme.accent} />
        )}
        <div className="relative z-10 w-full max-w-lg space-y-6 text-center">
          {isNewYear ? (
            <div className="space-y-1">
              <span
                dir="ltr"
                className="ny-gold-text tabular-nums block font-display text-5xl font-bold tracking-[0.22em] sm:text-6xl"
              >
                2027
              </span>
              <p className="font-script text-xl" style={{ color: theme.accent }}>
                عدّاد ليلة العام الجديد
              </p>
            </div>
          ) : (
            <div
              className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 shadow-xl"
              style={{
                backgroundColor: theme.sealColor,
                borderColor: theme.sealRim,
                color: "#FFF7EB",
              }}
            >
              <Clock className="h-8 w-8" aria-hidden="true" />
            </div>
          )}
          <div className="space-y-2">
            <h1 className="font-display text-3xl font-bold sm:text-4xl">
              {isNewYear ? "كبسولة ليلة رأس السنة" : "كبسولة زمنية"}
            </h1>
            <p className="text-sm sm:text-base" style={{ color: theme.textMuted }}>
              {copy.capsuleWaiting}
            </p>
          </div>
          <LiveCounter
            dateIso={state.unlockAt}
            label="موعد الفتح"
            theme={theme}
            variant={isNewYear ? "newyear" : "default"}
          />
          <p className="text-xs" style={{ color: theme.textMuted }}>
            سيتم فتحها تلقائياً في موعدها:{` `}
            <span dir="ltr" className="font-semibold">
              {new Date(state.unlockAt).toLocaleString("ar-EG", { timeZone: "Africa/Cairo" })}
            </span>
          </p>
          <button
            type="button"
            onClick={loadState}
            className="inline-flex min-h-[42px] items-center rounded-full border px-5 text-xs font-semibold"
            style={{ borderColor: theme.surfaceBorder, color: theme.accent }}
          >
            تحقّق الآن
          </button>
        </div>
      </main>
    );
  }

  // Secret Word Gate
  return (
    <main
      id="main-content"
      className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden px-4 py-12"
      style={{ background: theme.gradientBackdrop, color: theme.text }}
    >
      {isNewYear ? (
        <NewYearBackdrop />
      ) : (
        <ParticleField style={theme.particleStyle} color={theme.accent} />
      )}

      <motion.form
        key={`lock-card-${shakeCount}`}
        onSubmit={handleUnlock}
        initial={shakeCount > 0 ? { x: 0 } : { opacity: 0, y: 26, scale: 0.95 }}
        animate={
          shakeCount > 0
            ? { x: [0, -10, 10, -7, 7, -3, 3, 0] }
            : { opacity: 1, y: 0, scale: 1 }
        }
        transition={
          shakeCount > 0
            ? { duration: 0.42, ease: "easeInOut" }
            : { duration: 0.55, ease: [0.22, 1, 0.36, 1] }
        }
        className="relative z-10 w-full max-w-md rounded-3xl border p-7 text-center shadow-2xl backdrop-blur-md sm:p-9"
        style={{
          backgroundColor: theme.surface + "e6",
          borderColor: theme.surfaceBorder,
        }}
      >
        <motion.div
          animate={{ y: [0, -4, 0] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
          className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border-2 shadow-lg"
          style={{
            backgroundColor: theme.sealColor,
            borderColor: theme.sealRim,
            color: "#FFF7EB",
          }}
          aria-hidden="true"
        >
          <Lock className="h-7 w-7" />
        </motion.div>

        {isNewYear ? (
          <div className="mb-3">
            <span
              dir="ltr"
              className="ny-gold-text tabular-nums block font-display text-4xl font-bold tracking-[0.22em]"
            >
              2027
            </span>
          </div>
        ) : null}

        <h1 className="font-display text-3xl font-bold">
          {isNewYear ? "وصلتك هدية العام الجديد" : "وصلتك هدية خاصة"}
        </h1>
        <p className="mt-2 text-sm leading-relaxed" style={{ color: theme.textMuted }}>
          {copy.secretPrompt}
        </p>

        {state.isOwnerPreview ? (
          <p
            className="mt-3 rounded-2xl border px-3.5 py-2 text-[11px] leading-relaxed"
            style={{ borderColor: theme.sealRim + "44", color: theme.textMuted }}
          >
            معاينة صاحب الهدية — أدخل كلمة سر الهدية التي اخترتها عند الإنشاء (وليس كلمة سر حسابك).
          </p>
        ) : null}

        {state.secretWordHint ? (
          <p
            className="mt-3 inline-block rounded-full border px-4 py-1.5 text-xs"
            style={{ borderColor: theme.sealRim + "55", color: theme.accent }}
          >
            تلميح: {state.secretWordHint}
          </p>
        ) : null}

        <label className="relative mt-5 block text-start">
          <span className="sr-only">كلمة سر الهدية</span>
          <input
            type={showSecret ? "text" : "password"}
            name="gift-secret-phrase"
            value={secretInput}
            onChange={(e) => setSecretInput(e.target.value)}
            placeholder={copy.secretPlaceholder}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            data-lpignore="true"
            data-1p-ignore="true"
            required
            className="min-h-[50px] w-full rounded-2xl border bg-white/95 px-12 text-center text-base font-medium text-[#18131A] placeholder:text-[#7c727e] outline-none"
            style={{ borderColor: theme.sealRim + "88" }}
          />
          <button
            type="button"
            onClick={() => setShowSecret((prev) => !prev)}
            aria-label={showSecret ? "إخفاء كلمة السر" : "إظهار كلمة السر"}
            className="absolute inset-y-0 end-2 my-auto flex h-9 w-9 items-center justify-center rounded-xl text-[#645a66] transition-colors hover:bg-black/5 hover:text-[#18131A]"
          >
            {showSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </label>

        {errorMsg ? (
          <p role="alert" className="mt-3 text-xs font-medium text-rose-300">
            {errorMsg}
          </p>
        ) : null}

        <motion.button
          type="submit"
          disabled={submitting || !secretInput.trim()}
          whileHover={{ scale: 1.015 }}
          whileTap={{ scale: 0.97 }}
          className="mt-5 flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl text-sm font-bold shadow-lg transition-opacity hover:opacity-95 disabled:opacity-50"
          style={{ backgroundColor: theme.accent, color: theme.accentText }}
        >
          {submitting ? "جاري التحقق…" : "افتح هديتي"}
        </motion.button>
      </motion.form>
    </main>
  );
}
