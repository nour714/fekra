/**
 * Client-side image compression using Canvas API.
 * Resizes largest side to maxDimension, re-encodes as WebP (or JPEG fallback),
 * and strips ALL EXIF/GPS metadata automatically by redrawing pixels onto canvas.
 *
 * Tuned for mobile-first gift galleries: keeps photos crisp on Retina phones
 * while targeting <= 140KB per photo (~55% smaller on iOS JPEG & ~35% on WebP).
 */
export async function compressImageFile(
  file: File,
  options: { maxDimension?: number; quality?: number; targetBytes?: number } = {}
): Promise<{ blob: Blob; mimeType: "image/webp" | "image/jpeg"; filename: string }> {
  const maxDimension = options.maxDimension ?? 1080;
  const webpQuality = options.quality ?? 0.72;
  const jpegQuality = options.quality ?? 0.68;
  const targetBytes = options.targetBytes ?? 140_000;

  if (file.type === "image/svg+xml" || file.name.toLowerCase().endsWith(".svg")) {
    throw new Error("ملفات SVG غير مدعومة لأسباب أمنية. اختر صورة JPG أو PNG أو WebP.");
  }

  const bitmap = await createImageBitmap(file);
  try {
    const renderAtMaxDim = async (
      dim: number,
      preferredMime: "image/webp" | "image/jpeg" | null,
      q: number
    ): Promise<{ blob: Blob; mimeType: "image/webp" | "image/jpeg" }> => {
      let { width, height } = bitmap;
      if (width > dim || height > dim) {
        const ratio = Math.min(dim / width, dim / height);
        width = Math.max(1, Math.round(width * ratio));
        height = Math.max(1, Math.round(height * ratio));
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("تعذّر تجهيز معالج الصور في المتصفح.");

      ctx.drawImage(bitmap, 0, 0, width, height);

      const toBlob = (type: string, quality: number) =>
        new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

      if (preferredMime === "image/jpeg") {
        const jpegBlob = await toBlob("image/jpeg", q);
        if (!jpegBlob) throw new Error("فشل ضغط الصورة.");
        return { blob: jpegBlob, mimeType: "image/jpeg" };
      }

      let blob = await toBlob("image/webp", q);
      let mimeType: "image/webp" | "image/jpeg" = "image/webp";

      if (!blob || blob.type !== "image/webp") {
        blob = await toBlob("image/jpeg", jpegQuality);
        mimeType = "image/jpeg";
      }
      if (!blob) throw new Error("فشل ضغط الصورة.");

      return { blob, mimeType };
    };

    const initial = await renderAtMaxDim(maxDimension, null, webpQuality);
    let blob = initial.blob;
    const { mimeType } = initial;

    // Second pass: tighten quality if still above targetBytes
    if (blob.size > targetBytes) {
      const secondQ = mimeType === "image/webp" ? 0.58 : 0.56;
      const tighter = await renderAtMaxDim(maxDimension, mimeType, secondQ);
      if (tighter.blob.size < blob.size) {
        blob = tighter.blob;
      }
    }

    // Third pass (mainly iOS Safari JPEG on busy/high-detail photos): modestly downscale & re-encode
    if (blob.size > Math.round(targetBytes * 1.35) && maxDimension > 880) {
      const thirdQ = mimeType === "image/webp" ? 0.52 : 0.5;
      const compact = await renderAtMaxDim(880, mimeType, thirdQ);
      if (compact.blob.size < blob.size) {
        blob = compact.blob;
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
