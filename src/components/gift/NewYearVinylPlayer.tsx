"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ExternalLink, Mic, Music, Pause, Play, RotateCcw, Sparkles, Volume2, VolumeX } from "lucide-react";
import type { TemplateThemeTokens } from "@/lib/templates";

interface NewYearVinylPlayerProps {
  title: string;
  subtitle?: string;
  kind: "song" | "voice";
  theme: TemplateThemeTokens;
  playing: boolean;
  muted: boolean;
  loading: boolean;
  errorMsg: string | null;
  currentTime: number;
  duration: number;
  externalSongUrl?: string | null;
  onTogglePlay: () => void;
  onToggleMute: () => void;
  onSeek: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRetry: () => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "00:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function NewYearVinylPlayer({
  title,
  subtitle,
  kind,
  theme,
  playing,
  muted,
  loading,
  errorMsg,
  currentTime,
  duration,
  externalSongUrl,
  onTogglePlay,
  onToggleMute,
  onSeek,
  onRetry,
}: NewYearVinylPlayerProps) {
  const reduced = useReducedMotion();
  const progressMax = duration > 0 ? duration : 1;

  return (
    <section
      aria-label={title}
      className="relative overflow-hidden rounded-3xl border p-5 shadow-2xl backdrop-blur-md sm:p-6"
      style={{
        background:
          "linear-gradient(160deg, rgba(17, 32, 58, 0.90) 0%, rgba(10, 19, 36, 0.94) 100%)",
        borderColor: "rgba(240, 204, 118, 0.36)",
        color: theme.text,
        boxShadow:
          "0 20px 50px -16px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 244, 214, 0.14)",
      }}
    >
      {/* Subtle golden gala header */}
      <div className="mb-4 flex items-center justify-between gap-2">
        <span
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide"
          style={{ color: theme.accent }}
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{kind === "voice" ? "رسالة صوتية خاصة" : "أغنيتنا لبداية العام الجديد"}</span>
        </span>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? "إلغاء كتم الصوت" : "كتم الصوت"}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors hover:bg-white/5"
          style={{ borderColor: "rgba(240, 204, 118, 0.32)", color: theme.textMuted }}
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      </div>

      {/* Main Vinyl Stage */}
      <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-6">
        {/* Spinning Vinyl Record + Tonearm */}
        <div className="relative flex shrink-0 items-center justify-center p-1">
          {/* Ambient glow ring while playing */}
          {playing && !reduced ? (
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full"
              style={{
                background:
                  "radial-gradient(circle, rgba(240, 204, 118, 0.30) 40%, transparent 72%)",
              }}
              animate={{ scale: [0.98, 1.07, 0.98], opacity: [0.55, 0.9, 0.55] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
            />
          ) : null}

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={playing ? `إيقاف ${title}` : `تشغيل ${title}`}
            className="group relative flex h-32 w-32 cursor-pointer items-center justify-center rounded-full p-0 focus-visible:outline-2 sm:h-36 sm:w-36"
          >
            {/* Rotating grooved vinyl body */}
            <div
              className="animate-vinyl-spin absolute inset-0 rounded-full shadow-[0_14px_30px_rgba(0,0,0,0.65)]"
              style={{
                animationPlayState: playing && !reduced ? "running" : "paused",
                background:
                  "repeating-radial-gradient(circle at 50% 50%, #17080D 0px, #17080D 2px, #290E16 3px, #12060A 4.5px)",
                boxShadow:
                  "0 14px 30px rgba(0, 0, 0, 0.65), inset 0 0 0 2px rgba(240, 204, 118, 0.28)",
              }}
            >
              {/* Silky diagonal lacquer reflection sheen */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full opacity-45"
                style={{
                  background:
                    "conic-gradient(from 35deg, transparent 0deg, rgba(255, 224, 158, 0.32) 34deg, transparent 74deg, transparent 180deg, rgba(196, 48, 76, 0.35) 216deg, transparent 262deg)",
                }}
              />
            </div>

            {/* Champagne-Gold Center Label + Play/Pause Hub */}
            <div
              className="relative z-10 flex h-14 w-14 flex-col items-center justify-center rounded-full border-2 shadow-inner transition-transform duration-200 group-hover:scale-105"
              style={{
                background:
                  "radial-gradient(circle at 35% 30%, #FCE8B0 0%, #DFB357 70%, #AD7D2B 100%)",
                borderColor: "#7E162B",
                color: "#1B1107",
              }}
            >
              {loading ? (
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
              ) : playing ? (
                <Pause className="h-5 w-5 fill-current" />
              ) : (
                <Play className="h-5 w-5 translate-x-[-1px] fill-current" />
              )}
            </div>
          </button>

          {/* Gold Articulated Tonearm (decorative) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-1 end-0 z-20 origin-[82%_14%] transition-transform duration-500 ease-out"
            style={{
              transform: playing ? "rotate(14deg)" : "rotate(-10deg)",
            }}
          >
            <svg width="42" height="74" viewBox="0 0 42 74" fill="none">
              <circle cx="34" cy="10" r="6" fill="#E8C167" stroke="#6E4E1B" strokeWidth="1.5" />
              <circle cx="34" cy="10" r="2.2" fill="#2A1C0A" />
              <path
                d="M34 15 L25 54 L18 65"
                stroke="#F3D37E"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <rect
                x="12"
                y="62"
                width="9"
                height="6"
                rx="1.5"
                transform="rotate(28 16 65)"
                fill="#A81D34"
                stroke="#F3D37E"
                strokeWidth="1"
              />
            </svg>
          </div>
        </div>

        {/* Track Info + Controls + Scrubber */}
        <div className="min-w-0 w-full flex-1 text-center sm:text-start">
          <div className="flex items-center justify-center gap-2 sm:justify-start">
            {kind === "voice" ? (
              <Mic className="h-4 w-4 shrink-0" style={{ color: theme.accent }} aria-hidden="true" />
            ) : (
              <Music className="h-4 w-4 shrink-0" style={{ color: theme.accent }} aria-hidden="true" />
            )}
            <h3 className="truncate font-display text-xl font-bold sm:text-2xl">{title}</h3>
            {playing && !reduced ? (
              <span className="ms-1 inline-flex h-4 items-end gap-[2.5px]" aria-hidden="true">
                {[0, 1, 2, 3].map((bar) => (
                  <motion.span
                    key={bar}
                    className="w-[3px] rounded-full"
                    style={{ backgroundColor: theme.accent }}
                    animate={{ height: ["26%", "100%", "40%", "90%", "26%"] }}
                    transition={{
                      duration: 0.85 + bar * 0.12,
                      repeat: Infinity,
                      ease: "easeInOut",
                      delay: bar * 0.1,
                    }}
                  />
                ))}
              </span>
            ) : null}
          </div>

          {subtitle ? (
            <p className="mt-1 truncate text-xs sm:text-sm" style={{ color: theme.textMuted }}>
              {subtitle}
            </p>
          ) : null}

          <div className="mt-4 flex items-center gap-2.5" dir="ltr">
            <span
              className="w-10 shrink-0 text-start text-[11px] tabular-nums"
              style={{ color: theme.textMuted }}
            >
              {formatTime(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={progressMax}
              step={0.1}
              value={Math.min(currentTime, progressMax)}
              onChange={onSeek}
              aria-label={`التحكم في موضع ${title}`}
              className="h-1.5 min-w-0 w-full flex-1 cursor-pointer accent-current"
              style={{ color: theme.accent }}
            />
            <span
              className="w-10 shrink-0 text-end text-[11px] tabular-nums"
              style={{ color: theme.textMuted }}
            >
              {formatTime(duration)}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-3 sm:justify-start">
            <button
              type="button"
              onClick={onTogglePlay}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-4 text-xs font-bold shadow-sm transition-opacity hover:opacity-90"
              style={{ backgroundColor: theme.accent, color: theme.accentText }}
            >
              {playing ? (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>إيقاف مؤقت</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{kind === "voice" ? "استمع للرسالة" : "شغّل الأسطوانة"}</span>
                </>
              )}
            </button>

            {externalSongUrl ? (
              <a
                href={externalSongUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium underline-offset-4 hover:underline"
                style={{ color: theme.accent }}
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>الاستماع كاملاً</span>
              </a>
            ) : null}
          </div>
        </div>
      </div>

      {errorMsg ? (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-red-400/40 bg-red-500/10 px-3 py-2 text-xs">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1 font-semibold underline"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            إعادة
          </button>
        </div>
      ) : null}
    </section>
  );
}
