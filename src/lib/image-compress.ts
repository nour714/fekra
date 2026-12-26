/**
 * Client-side image compression using Canvas API.
 * Resizes largest side to maxDimension, re-encodes as WebP (or JPEG fallback),
 * and strips ALL EXIF/GPS metadata automatically by redrawing pixels onto canvas.
 */
export async function compressImageFile(
  file: File,
  options: { maxDimension?: number; quality?: number } = {}
): Promise<{ blob: Blob; mimeType: "image/webp" | "image/jpeg"; filename: string }> {
  const maxDimension = options.maxDimension ?? 1440;
  const quality = options.quality ?? 0.8;

  if (file.type === "image/svg+xml" || file.name.toLowerCase().endsWith(".svg")) {
    throw new Error("ملفات SVG غير مدعومة لأسباب أمنية. اختر صورة JPG أو PNG أو WebP.");
  }

  const bitmap = await createImageBitmap(file);
  try {
    let { width, height } = bitmap;
    if (width > maxDimension || height > maxDimension) {
      const ratio = Math.min(maxDimension / width, maxDimension / height);
      width = Math.max(1, Math.round(width * ratio));
      height = Math.max(1, Math.round(height * ratio));
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("تعذّر تجهيز معالج الصور في المتصفح.");

    ctx.drawImage(bitmap, 0, 0, width, height);

    const toBlob = (type: string, q: number) =>
      new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, q));

    let blob = await toBlob("image/webp", quality);
    let mimeType: "image/webp" | "image/jpeg" = "image/webp";

    if (!blob || blob.type !== "image/webp") {
      blob = await toBlob("image/jpeg", quality);
      mimeType = "image/jpeg";
    }
    if (!blob) throw new Error("فشل ضغط الصورة.");

    // Second pass if still above 450KB
    if (blob.size > 450_000) {
      const tighter = await toBlob(mimeType, 0.65);
      if (tighter && tighter.size < blob.size) {
        blob = tighter;
      }
    }

    const ext = mimeType === "image/webp" ? "webp" : "jpg";
    const filename = `photo.${ext}`;
    return { blob, mimeType, filename };
  } finally {
    bitmap.close();
  }
}

export function detectSupportedAudioMime(): { mimeType: string; extension: string } | null {
  if (typeof window === "undefined" || typeof MediaRecorder === "undefined") {
    return null;
  }
  const candidates = [
    { mimeType: "audio/mp4", extension: "m4a" }, // iOS Safari friendly
    { mimeType: "audio/webm;codecs=opus", extension: "webm" }, // Chrome / Android / Firefox
    { mimeType: "audio/webm", extension: "webm" },
  ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: "", extension: "webm" };
}
