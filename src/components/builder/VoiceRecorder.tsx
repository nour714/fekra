"use client";

import { useEffect, useRef, useState } from "react";
import { Film, Loader2, Mic, Square, Trash2, Upload } from "lucide-react";
import { extractAudioFromMediaFile } from "@/lib/audio-extract";
import { APP_CONFIG } from "@/lib/config";
import { detectSupportedAudioMime } from "@/lib/image-compress";

interface VoiceRecorderProps {
  isLoggedIn: boolean;
  uploadedMediaId: string | null;
  uploadedPreviewUrl: string | null;
  maxDurationSec?: number;
  onUploaded: (mediaId: string, previewUrl: string, durationSec: number) => void;
  onClear: () => void;
  onRequireAuth: () => void;
}

export function VoiceRecorder({
  isLoggedIn,
  uploadedMediaId,
  uploadedPreviewUrl,
  maxDurationSec = APP_CONFIG.quotas.maxVoiceDurationSec,
  onUploaded,
  onClear,
  onRequireAuth,
}: VoiceRecorderProps) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const secondsRef = useRef(0);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const uploadBlob = async (blob: Blob, ext: string, durationSec: number) => {
    setUploading(true);
    setStatusMsg("جاري رفع الصوت…");
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", blob, `voice.${ext}`);
      formData.append("kind", "voice_note");
      formData.append("durationSec", String(durationSec));
      const res = await fetch("/api/media/upload", { method: "POST", body: formData });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        media?: { id: string; previewUrl: string };
      };
      if (!res.ok || !data.media) {
        setError(data.error || "فشل رفع الملف الصوتي");
        return;
      }
      onUploaded(data.media.id, data.media.previewUrl, durationSec);
    } catch {
      setError("تعذّر رفع الملف الصوتي");
    } finally {
      setUploading(false);
      setStatusMsg(null);
    }
  };

  const startRecording = async () => {
    if (!isLoggedIn) {
      onRequireAuth();
      return;
    }
    setError(null);
    const chosen = detectSupportedAudioMime();
    if (!chosen || !navigator.mediaDevices?.getUserMedia) {
      setError("متصفحك لا يدعم التسجيل المباشر — يمكنك رفع ملف صوتي بدلاً من ذلك.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorderOptions: MediaRecorderOptions = { audioBitsPerSecond: 32_000 };
      if (chosen.mimeType) recorderOptions.mimeType = chosen.mimeType;
      let recorder: MediaRecorder;
      try {
        recorder = new MediaRecorder(stream, recorderOptions);
      } catch {
        recorder = chosen.mimeType
          ? new MediaRecorder(stream, { mimeType: chosen.mimeType })
          : new MediaRecorder(stream);
      }

      chunksRef.current = [];
      secondsRef.current = 0;
      setSeconds(0);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (timerRef.current) window.clearInterval(timerRef.current);
        setRecording(false);
        const rawType = (recorder.mimeType || chosen.mimeType || "audio/webm").split(";")[0];
        const blob = new Blob(chunksRef.current, { type: rawType });
        if (blob.size > 0) {
          void uploadBlob(blob, chosen.extension, Math.max(1, secondsRef.current));
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);

      timerRef.current = window.setInterval(() => {
        secondsRef.current += 1;
        setSeconds(secondsRef.current);
        if (secondsRef.current >= maxDurationSec) {
          recorder.stop();
        }
      }, 1000);
    } catch {
      setError("تعذّر الوصول للميكروفون. اسمح بالصلاحية وجرّب مرة أخرى.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!isLoggedIn) {
      onRequireAuth();
      return;
    }

    setUploading(true);
    setError(null);
    setStatusMsg("جاري تجهيز الملف…");
    try {
      const prepared = await extractAudioFromMediaFile(file, {
        maxDurationSec,
        onProgress: (msg) => setStatusMsg(msg),
      });
      await uploadBlob(prepared.blob, prepared.extension, prepared.durationSec);
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : "تعذّر استخراج الصوت من الملف، جرّب ملفاً آخر."
      );
      setUploading(false);
      setStatusMsg(null);
    }
  };

  const handleClearVoice = async () => {
    if (!uploadedMediaId || deleting) return;
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch(`/api/media/${encodeURIComponent(uploadedMediaId)}`, {
        method: "DELETE",
      });
      if (!res.ok && res.status !== 404) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error || "تعذّر حذف التسجيل الصوتي من الخادم.");
        return;
      }
      onClear();
    } catch {
      setError("تعذّر الاتصال بالخادم لحذف التسجيل الصوتي.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)]/50 p-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            رسالة صوتية أو صوت من فيديو (اختياري)
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            سجّل بصوتك أو ارفع ملف صوتي أو فيديو وسنستخرج منه الصوت تلقائياً — يشتغل فور فتح الظرف (حتى{" "}
            {maxDurationSec} ثانية)
          </p>
        </div>
      </div>

      {uploadedMediaId && uploadedPreviewUrl ? (
        <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-white p-3">
          <audio src={uploadedPreviewUrl} controls className="w-full" />
          <button
            type="button"
            disabled={deleting}
            onClick={handleClearVoice}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 hover:underline disabled:opacity-60"
          >
            {deleting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Trash2 className="h-3.5 w-3.5" />
            )}
            <span>{deleting ? "جاري الحذف…" : "حذف التسجيل الصوتي"}</span>
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          {!recording ? (
            <button
              type="button"
              disabled={uploading}
              onClick={startRecording}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
            >
              <Mic className="h-4 w-4" />
              <span>{uploading ? "جاري الرفع…" : "ابدأ التسجيل"}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white"
            >
              <Square className="h-4 w-4 fill-current" />
              <span className="tabular-nums">
                إيقاف ({seconds}/{maxDurationSec}ث)
              </span>
            </button>
          )}

          <label
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-white px-4 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-muted)] ${
              uploading || recording ? "pointer-events-none opacity-60" : "cursor-pointer"
            }`}
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-primary)]" />
            ) : (
              <span className="inline-flex items-center gap-1">
                <Upload className="h-4 w-4" />
                <Film className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              </span>
            )}
            <span>{statusMsg || "رفع صوت أو فيديو"}</span>
            <input
              type="file"
              accept="audio/*,video/*,.m4a,.mp3,.webm,.wav,.ogg,.mp4,.mov,.m4v"
              className="sr-only"
              onChange={handleFileUpload}
              disabled={uploading || recording}
            />
          </label>
        </div>
      )}

      {error ? (
        <p role="alert" className="text-xs font-medium text-rose-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
