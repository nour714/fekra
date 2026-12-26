"use client";

import { useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { APP_CONFIG } from "@/lib/config";
import { compressImageFile } from "@/lib/image-compress";

export interface BuilderPhotoItem {
  mediaId: string;
  previewUrl: string;
  caption: string;
  revealChar: string;
}

interface ImageUploaderProps {
  isLoggedIn: boolean;
  photos: BuilderPhotoItem[];
  onChange: (next: BuilderPhotoItem[]) => void;
  onRequireAuth: () => void;
}

export function ImageUploader({
  isLoggedIn,
  photos,
  onChange,
  onRequireAuth,
}: ImageUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files || []);
    e.target.value = "";
    if (fileList.length === 0) return;

    if (!isLoggedIn) {
      onRequireAuth();
      return;
    }

    const remaining = APP_CONFIG.quotas.maxPhotosPerGift - photos.length;
    if (remaining <= 0) {
      setError(`الحد الأقصى ${APP_CONFIG.quotas.maxPhotosPerGift} صور للهدية.`);
      return;
    }

    setUploading(true);
    setError(null);
    const added: BuilderPhotoItem[] = [];

    try {
      for (const file of fileList.slice(0, remaining)) {
        const compressed = await compressImageFile(file);
        const formData = new FormData();
        formData.append("file", compressed.blob, compressed.filename);
        formData.append("kind", "photo");
        const res = await fetch("/api/media/upload", { method: "POST", body: formData });
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
          media?: { id: string; previewUrl: string };
        };
        if (!res.ok || !data.media) {
          throw new Error(data.error || "فشل رفع إحدى الصور");
        }
        added.push({
          mediaId: data.media.id,
          previewUrl: data.media.previewUrl,
          caption: "",
          revealChar: "",
        });
      }
      if (added.length > 0) {
        onChange([...photos, ...added]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "فشل رفع الصور");
    } finally {
      setUploading(false);
    }
  };

  const handleDeletePhoto = async (mediaId: string) => {
    if (deletingId) return;
    setDeletingId(mediaId);
    setError(null);

    try {
      const res = await fetch(`/api/media/${encodeURIComponent(mediaId)}`, {
        method: "DELETE",
      });
      if (!res.ok && res.status !== 404) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error || "تعذّر حذف الصورة من الخادم، جرّب مرة أخرى.");
        return;
      }
      onChange(photos.filter((p) => p.mediaId !== mediaId));
    } catch {
      setError("تعذّر الاتصال بالخادم لحذف الصورة، جرّب مرة أخرى.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            معرض الصور ({photos.length}/{APP_CONFIG.quotas.maxPhotosPerGift})
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            تُضغط تلقائياً وتُزال بيانات الموقع (GPS) لحماية خصوصيتك.
          </p>
        </div>

        <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--surface-ink)] px-4 text-xs font-semibold text-white hover:opacity-90">
          <ImagePlus className="h-4 w-4" />
          <span>{uploading ? "جاري الضغط والرفع…" : "إضافة صور"}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="sr-only"
            disabled={uploading || photos.length >= APP_CONFIG.quotas.maxPhotosPerGift}
            onChange={handleFiles}
          />
        </label>
      </div>

      {photos.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {photos.map((photo, idx) => {
            const isDeleting = deletingId === photo.mediaId;
            return (
              <div
                key={photo.mediaId}
                className={`flex flex-col gap-2 rounded-2xl border border-[var(--border-subtle)] bg-white p-3 transition-opacity ${
                  isDeleting ? "opacity-50" : ""
                }`}
              >
                <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-[var(--surface-muted)]">
                  <img
                    src={photo.previewUrl}
                    alt={`صورة ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    disabled={Boolean(deletingId)}
                    onClick={() => handleDeletePhoto(photo.mediaId)}
                    aria-label={`حذف صورة ${idx + 1}`}
                    className="absolute start-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/65 text-white hover:bg-rose-700 disabled:opacity-60"
                  >
                    {isDeleting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </button>
                </div>
                <input
                  type="text"
                  placeholder="تعليق قصير تحت الصورة (اختياري)"
                  maxLength={180}
                  value={photo.caption}
                  disabled={isDeleting}
                  onChange={(e) => {
                    const next = [...photos];
                    next[idx] = { ...next[idx], caption: e.target.value };
                    onChange(next);
                  }}
                  className="min-h-[38px] rounded-xl border border-[var(--border-subtle)] px-3 text-xs outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
            );
          })}
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="text-xs font-medium text-rose-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
