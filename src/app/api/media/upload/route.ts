import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { APP_CONFIG } from "@/lib/config";
import { dbRepo } from "@/lib/db";
import type { MediaKind } from "@/lib/db/types";
import { generateUuid, getClientIp, verifyTurnstileToken } from "@/lib/security";
import { getLiveSiteSettings } from "@/lib/site-settings-server";
import { putMediaObject } from "@/lib/storage";
import { verifyMagicBytes } from "@/lib/validation";

const MIME_TO_EXT: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/webm": "webm",
  "audio/mpeg": "mp3",
  "audio/aac": "aac",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/wave": "wav",
  "audio/ogg": "ogg",
};

export async function POST(request: Request) {
  try {
    const session = await requireSession();
    const formData = await request.formData();
    const file = formData.get("file");
    const kind = String(formData.get("kind") || "photo") as MediaKind;
    const turnstileToken = formData.get("turnstileToken")?.toString() || null;
    const durationRaw = Number(formData.get("durationSec") || 0);

    if (!["photo", "voice_note", "scratch_image", "payment_receipt"].includes(kind)) {
      return NextResponse.json({ error: "نوع الملف غير مدعوم" }, { status: 400 });
    }

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "لم يتم إرسال ملف" }, { status: 400 });
    }

    const turnstileOk = await verifyTurnstileToken(turnstileToken, getClientIp(request));
    if (!turnstileOk) {
      return NextResponse.json({ error: "فشل التحقق الأمني" }, { status: 400 });
    }

    const settings = await getLiveSiteSettings();

    // Daily upload quota per account (admins bypass quota)
    if (session.role !== "admin") {
      const dayAgoIso = new Date(Date.now() - 86400_000).toISOString();
      const recentUploads = await dbRepo.countUploadsByUserSince(session.userId, dayAgoIso);
      if (recentUploads >= settings.quotas.maxUploadsPerUserPerDay) {
        return NextResponse.json(
          { error: "وصلت للحد اليومي لرفع الملفات. جرّب غداً." },
          { status: 429 }
        );
      }
    }

    const normalizedMime = (file.type || "").toLowerCase().split(";")[0]?.trim() || "";
    const isAudio = kind === "voice_note";

    if (normalizedMime === "image/svg+xml" || file.name.toLowerCase().endsWith(".svg")) {
      return NextResponse.json({ error: "ملفات SVG غير مسموح بها لأسباب أمنية" }, { status: 400 });
    }

    const allowedList: readonly string[] = isAudio
      ? APP_CONFIG.allowedAudioMime
      : APP_CONFIG.allowedImageMime;
    if (!allowedList.includes(normalizedMime)) {
      return NextResponse.json(
        { error: isAudio ? "صيغة الصوت غير مدعومة" : "استخدم صورة بصيغة WebP أو JPG أو PNG" },
        { status: 400 }
      );
    }

    const maxBytes = isAudio ? APP_CONFIG.quotas.maxVoiceBytes : APP_CONFIG.quotas.maxPhotoBytes;
    if (file.size <= 0 || file.size > maxBytes) {
      return NextResponse.json(
        {
          error: isAudio
            ? "حجم الملف الصوتي كبير جداً (الحد الأقصى 4MB)"
            : "حجم الصورة كبير جداً (الحد الأقصى 1.5MB)",
        },
        { status: 400 }
      );
    }

    if (isAudio && durationRaw > settings.quotas.maxVoiceDurationSec + 3) {
      return NextResponse.json(
        { error: `المدة القصوى للتسجيل الصوتي ${settings.quotas.maxVoiceDurationSec} ثانية` },
        { status: 400 }
      );
    }

    const arrayBuf = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuf);
    if (!verifyMagicBytes(bytes, normalizedMime)) {
      return NextResponse.json(
        { error: "محتوى الملف لا يطابق صيغته الحقيقية" },
        { status: 400 }
      );
    }

    const ext = MIME_TO_EXT[normalizedMime] || (isAudio ? "webm" : "webp");
    const storageKey = `uploads/${session.userId}/${generateUuid()}.${ext}`;

    await putMediaObject({
      key: storageKey,
      body: Buffer.from(bytes),
      contentType: normalizedMime,
    });

    const media = await dbRepo.createMedia({
      giftId: null,
      ownerId: session.userId,
      kind,
      storageKey,
      mimeType: normalizedMime,
      byteSize: bytes.byteLength,
      durationSec: isAudio && durationRaw > 0 ? Math.min(Math.round(durationRaw), settings.quotas.maxVoiceDurationSec) : null,
      caption: null,
      revealChar: null,
      sortOrder: 0,
    });

    return NextResponse.json(
      {
        media: {
          id: media.id,
          kind: media.kind,
          mimeType: media.mimeType,
          byteSize: media.byteSize,
          durationSec: media.durationSec,
          previewUrl: `/api/media/${media.id}`,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "يجب تسجيل الدخول أولاً لرفع الملفات" }, { status: 401 });
    }
    console.error("[api/media/upload] upload error:", err);
    return NextResponse.json({ error: "فشل رفع الملف، حاول مرة أخرى" }, { status: 500 });
  }
}
