"use client";

import type { MediaKind } from "./db/types";

export interface UploadedMediaResult {
  id: string;
  kind: MediaKind;
  mimeType: string;
  byteSize: number;
  durationSec: number | null;
  previewUrl: string;
}

interface DirectUploadInitResponse {
  mode?: "supabase_signed" | "proxy";
  signedUrl?: string;
  cacheControl?: string;
  contentType?: string;
  ticket?: string;
  error?: string;
}

interface UploadApiResponse {
  error?: string;
  media?: UploadedMediaResult;
}

/**
 * Uploads an image or audio file directly to Supabase Storage via a server-signed upload URL
 * so file bytes never consume Vercel Fast Origin Transfer.
 * Automatically falls back to `/api/media/upload` if direct upload is unavailable or fails.
 */
export async function uploadMediaFile(params: {
  blob: Blob;
  filename: string;
  kind: MediaKind;
  durationSec?: number;
  fallbackError?: string;
}): Promise<UploadedMediaResult> {
  const {
    blob,
    filename,
    kind,
    durationSec,
    fallbackError = "فشل رفع الملف، حاول مرة أخرى",
  } = params;

  const normalizedMime = (blob.type || "").toLowerCase().split(";")[0]?.trim() || "";

  // Attempt 1: Direct upload via signed URL (0 bytes through Vercel Serverless Function)
  if (normalizedMime && blob.size > 0) {
    try {
      const initRes = await fetch("/api/media/direct-upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          mimeType: normalizedMime,
          byteSize: blob.size,
          filename,
          durationSec: typeof durationSec === "number" ? durationSec : undefined,
        }),
      });

      const initData = (await initRes.json().catch(() => ({}))) as DirectUploadInitResponse;

      // Hard validation / auth / quota errors must surface immediately without retrying proxy
      if (initRes.status === 400 || initRes.status === 401 || initRes.status === 429) {
        throw new Error(initData.error || fallbackError);
      }

      if (
        initRes.ok &&
        initData.mode === "supabase_signed" &&
        initData.signedUrl &&
        initData.ticket
      ) {
        const uploadHeaders: Record<string, string> = { "x-upsert": "true" };
        const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
        if (anonKey) {
          uploadHeaders.apikey = anonKey;
        }

        const fd = new FormData();
        fd.append("cacheControl", initData.cacheControl || "31536000");
        const typedFile = new File([blob], filename, {
          type: initData.contentType || normalizedMime,
        });
        fd.append("", typedFile);

        const putRes = await fetch(initData.signedUrl, {
          method: "PUT",
          headers: uploadHeaders,
          body: fd,
        });

        if (putRes.ok) {
          const finRes = await fetch("/api/media/direct-upload", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ticket: initData.ticket }),
          });
          const finData = (await finRes.json().catch(() => ({}))) as UploadApiResponse;
          if (finRes.ok && finData.media) {
            return finData.media;
          }
          if (finRes.status === 400 || finRes.status === 401) {
            throw new Error(finData.error || fallbackError);
          }
        }
      }
    } catch (err) {
      // Re-throw explicit validation/auth/quota errors; silently fall back on transport/CORS issues
      if (err instanceof Error && err.message && !isTransportError(err)) {
        throw err;
      }
    }
  }

  // Attempt 2: Standard server-proxied upload fallback (local dev, R2, Blob, or network fallback)
  const formData = new FormData();
  formData.append("file", blob, filename);
  formData.append("kind", kind);
  if (typeof durationSec === "number") {
    formData.append("durationSec", String(durationSec));
  }

  const res = await fetch("/api/media/upload", { method: "POST", body: formData });
  const data = (await res.json().catch(() => ({}))) as UploadApiResponse;
  if (!res.ok || !data.media) {
    throw new Error(data.error || fallbackError);
  }
  return data.media;
}

function isTransportError(err: Error): boolean {
  return (
    err instanceof TypeError ||
    err.name === "AbortError" ||
    /network|fetch|load failed/i.test(err.message)
  );
}
