"use client";

import { type RefObject, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ExternalLink, Mic, Music, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import type { TemplateThemeTokens } from "@/lib/templates";
import { NewYearVinylPlayer } from "./NewYearVinylPlayer";

interface AudioPlayerProps {
  src: string;
  title: string;
  subtitle?: string;
  kind?: "song" | "voice";
  theme: TemplateThemeTokens;
  variant?: "default" | "newyear";
  autoStartTrigger?: boolean;
  externalSongUrl?: string | null;
  externalAudioRef?: RefObject<HTMLAudioElement | null>;
  onPlayStart?: () => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "00:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function AudioPlayer({
  src,
  title,
  subtitle,
  kind = "song",
  theme,
  variant = "default",
  autoStartTrigger = false,
  externalSongUrl,
  externalAudioRef,
  onPlayStart,
}: AudioPlayerProps) {
  const internalAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioRef = externalAudioRef ?? internalAudioRef;
  const onPlayStartRef = useRef(onPlayStart);
  onPlayStartRef.current = onPlayStart;

  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;

    const syncFromElement = () => {
      setPlaying(!el.paused && !el.ended);
      setMuted(el.muted);
      setCurrentTime(Number.isFinite(el.currentTime) ? el.currentTime : 0);
      setDuration(Number.isFinite(el.duration) ? el.duration : 0);
    };

    const handleLoadedMetadata = () => {
      setDuration(Number.isFinite(el.duration) ? el.duration : 0);
    };
    const handleTimeUpdate = () => {
      setCurrentTime(Number.isFinite(el.currentTime) ? el.currentTime : 0);
    };
    const handleEnded = () => setPlaying(false);
    const handlePlay = () => {
      setPlaying(true);
      setLoading(false);
      setErrorMsg(null);
      onPlayStartRef.current?.();
    };
    const handlePause = () => setPlaying(false);
    const handleWaiting = () => setLoading(true);
    const handlePlaying = () => {
      setLoading(false);
      setPlaying(true);
    };
    const handleError = () => {
      setLoading(false);
      setPlaying(false);
      setErrorMsg("حدثت مشكلة في تحميل الصوت");
    };

    syncFromElement();

    el.addEventListener("loadedmetadata", handleLoadedMetadata);
    el.addEventListener("durationchange", handleLoadedMetadata);
    el.addEventListener("timeupdate", handleTimeUpdate);
    el.addEventListener("ended", handleEnded);
    el.addEventListener("play", handlePlay);
    el.addEventListener("pause", handlePause);
    el.addEventListener("waiting", handleWaiting);
    el.addEventListener("playing", handlePlaying);
    el.addEventListener("error", handleError);

    return () => {
      el.removeEventListener("loadedmetadata", handleLoadedMetadata);
      el.removeEventListener("durationchange", handleLoadedMetadata);
      el.removeEventListener("timeupdate", handleTimeUpdate);
      el.removeEventListener("ended", handleEnded);
      el.removeEventListener("play", handlePlay);
      el.removeEventListener("pause", handlePause);
      el.removeEventListener("waiting", handleWaiting);
      el.removeEventListener("playing", handlePlaying);
      el.removeEventListener("error", handleError);
    };
  }, [audioRef, src]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el || !autoStartTrigger) return;
    if (!el.paused && !el.ended) {
      setPlaying(true);
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    el.play()
      .then(() => {
        setPlaying(true);
        setLoading(false);
      })
      .catch(() => {
        // Mobile browser blocked autoplay outside gesture — show clean tap-to-play state
        setPlaying(false);
        setLoading(false);
      });
  }, [audioRef, autoStartTrigger, src]);

  const togglePlay = async () => {
    const el = audioRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
      setPlaying(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      await el.play();
      setPlaying(true);
    } catch {
      setErrorMsg("تعذّر تشغيل الصوت الآن — اضغط إعادة المحاولة");
      setPlaying(false);
    } finally {
      setLoading(false);
    }
  };

  const toggleMute = () => {
    const el = audioRef.current;
    if (!el) return;
    el.muted = !muted;
    setMuted(!muted);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const el = audioRef.current;
    const val = Number(e.target.value);
    if (el && Number.isFinite(val)) {
      el.currentTime = val;
      setCurrentTime(val);
    }
  };

  const progressMax = duration > 0 ? duration : 1;

  const handleRetry = () => {
    audioRef.current?.load();
    togglePlay();
  };

  if (variant === "newyear") {
    return (
      <>
        {!externalAudioRef ? (
          <audio
            ref={internalAudioRef}
            src={src}
            preload="metadata"
            loop={kind === "song"}
            playsInline
          />
        ) : null}
        <NewYearVinylPlayer
          title={title}
          subtitle={subtitle}
          kind={kind}
          theme={theme}
          playing={playing}
          muted={muted}
          loading={loading}
          errorMsg={errorMsg}
          currentTime={currentTime}
          duration={duration}
          externalSongUrl={externalSongUrl}
          onTogglePlay={togglePlay}
          onToggleMute={toggleMute}
          onSeek={handleSeek}
          onRetry={handleRetry}
        />
      </>
    );
  }

  return (
    <div
      className="rounded-3xl border p-4 shadow-md sm:p-5"
      style={{
        backgroundColor: theme.surface,
        borderColor: theme.surfaceBorder,
        color: theme.text,
      }}
    >
      {!externalAudioRef ? (
        <audio
          ref={internalAudioRef}
          src={src}
          preload="metadata"
          loop={kind === "song"}
          playsInline
        />
      ) : null}

      <div className="flex items-center gap-3">
        <div className="relative shrink-0">
          {playing && !reduced ? (
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full"
              style={{ border: `2px solid ${theme.accent}` }}
              animate={{ scale: [1, 1.28], opacity: [0.6, 0] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: "easeOut" }}
            />
          ) : null}
          <motion.button
            type="button"
            onClick={togglePlay}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.93 }}
            aria-label={playing ? `إيقاف ${title}` : `تشغيل ${title}`}
            className="relative flex h-12 w-12 items-center justify-center rounded-full shadow-md"
            style={{
              backgroundColor: theme.accent,
              color: theme.accentText,
            }}
          >
            {loading ? (
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : playing ? (
              <Pause className="h-5 w-5" />
            ) : (
              <Play className="h-5 w-5 translate-x-[-1px]" />
            )}
          </motion.button>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            {kind === "voice" ? (
              <Mic className="h-3.5 w-3.5 shrink-0" style={{ color: theme.accent }} aria-hidden="true" />
            ) : (
              <Music className="h-3.5 w-3.5 shrink-0" style={{ color: theme.accent }} aria-hidden="true" />
            )}
            <p className="truncate text-sm font-semibold">{title}</p>
            {playing && !reduced ? (
              <span className="ms-1 inline-flex h-3.5 items-end gap-[2px]" aria-hidden="true">
                {[0, 1, 2, 3].map((bar) => (
                  <motion.span
                    key={bar}
                    className="w-[2.5px] rounded-full"
                    style={{ backgroundColor: theme.accent }}
                    animate={{ height: ["28%", "100%", "42%", "88%", "28%"] }}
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
            <p className="truncate text-xs" style={{ color: theme.textMuted }}>
              {subtitle}
            </p>
          ) : null}
        </div>

        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? "إلغاء كتم الصوت" : "كتم الصوت"}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border"
          style={{ borderColor: theme.surfaceBorder, color: theme.textMuted }}
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      </div>

      <div className="mt-3 flex items-center gap-2.5" dir="ltr">
        <span className="w-10 shrink-0 text-start text-[11px] tabular-nums" style={{ color: theme.textMuted }}>
          {formatTime(currentTime)}
        </span>
        <input
          type="range"
          min={0}
          max={progressMax}
          step={0.1}
          value={Math.min(currentTime, progressMax)}
          onChange={handleSeek}
          aria-label={`التحكم في موضع ${title}`}
          className="h-1.5 min-w-0 w-full flex-1 cursor-pointer accent-current"
          style={{ color: theme.accent }}
        />
        <span className="w-10 shrink-0 text-end text-[11px] tabular-nums" style={{ color: theme.textMuted }}>
          {formatTime(duration)}
        </span>
      </div>

      {errorMsg ? (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-red-400/40 bg-red-500/10 px-3 py-2 text-xs">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => {
              audioRef.current?.load();
              togglePlay();
            }}
            className="inline-flex items-center gap-1 font-semibold underline"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            إعادة
          </button>
        </div>
      ) : null}

      {externalSongUrl ? (
        <a
          href={externalSongUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium underline-offset-4 hover:underline"
          style={{ color: theme.accent }}
        >
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          <span>استمع لأغنيتنا كاملة على الرابط الخارجي</span>
        </a>
      ) : null}
    </div>
  );
}
