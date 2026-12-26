"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Mic, Square, Trash2, Upload } from "lucide-react";
import { APP_CONFIG } from "@/lib/config";
import { detectSupportedAudioMime } from "@/lib/image-compress";

interface VoiceRecorderProps {
  isLoggedIn: boolean;
  uploadedMediaId: string | null;
  uploadedPreviewUrl: string | null;
  onUploaded: (mediaId: string, previewUrl: string, durationSec: number) => void;
  onClear: () => void;
  onRequireAuth: () => void;
}

export function VoiceRecorder({
  isLoggedIn,
  uploadedMediaId,
  uploadedPreviewUrl,
  onUploaded,
  onClear,
  onRequireAuth,
}: VoiceRecorderProps) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [uploading, setUploading] = useState(false);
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
        setError(data.error || "فشل رفع التسجيل الصوتي");
        return;
      }
      onUploaded(data.media.id, data.media.previewUrl, durationSec);
    } catch {
      setError("تعذّر رفع التسجيل الصوتي");
    } finally {
      setUploading(false);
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
      const recorder = chosen.mimeType
        ? new MediaRecorder(stream, { mimeType: chosen.mimeType })
        : new MediaRecorder(stream);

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
        if (secondsRef.current >= APP_CONFIG.quotas.maxVoiceDurationSec) {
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
    const ext = file.name.split(".").pop()?.toLowerCase() || "m4a";
    await uploadBlob(file, ext, 0);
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
            رسالة صوتية بصوتك (اختياري)
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            حتى {APP_CONFIG.quotas.maxVoiceDurationSec} ثانية — متوافق مع iPhone وAndroid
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
                إيقاف ({seconds}/{APP_CONFIG.quotas.maxVoiceDurationSec}ث)
              </span>
            </button>
          )}

          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-white px-4 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-muted)]">
            <Upload className="h-4 w-4" />
            <span>رفع ملف صوتي</span>
            <input
              type="file"
              accept="audio/mp4,audio/mpeg,audio/webm,audio/aac,.m4a,.mp3,.webm"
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
