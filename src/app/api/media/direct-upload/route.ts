import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSession } from "@/lib/auth";
import { APP_CONFIG } from "@/lib/config";
import { dbRepo } from "@/lib/db";
import type { MediaKind } from "@/lib/db/types";
import {
  createUploadTicket,
  generateUuid,
  getClientIp,
  verifyTurnstileToken,
  verifyUploadTicket,
} from "@/lib/security";
import { getLiveSiteSettings } from "@/lib/site-settings-server";
import {
  createDirectUploadTarget,
  deleteMediaObjects,
  getDirectMediaUrlIfSafe,
  inspectUploadedMediaObject,
} from "@/lib/storage";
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

const initSchema = z.object({
  kind: z.enum(["photo", "voice_note", "scratch_image", "payment_receipt"]),
  mimeType: z.string().trim().min(1).max(100),
  byteSize: z.number().int().positive(),
  filename: z.string().trim().max(200).optional(),
  durationSec: z.number().min(0).max(600).optional(),
  turnstileToken: z.string().max(4096).nullable().optional(),
});

const finalizeSchema = z.object({
  ticket: z.string().min(10).max(4096),
});

/**
 * Step 1: Validate quotas & metadata and issue a signed direct-upload URL + HMAC ticket.
 * If direct upload is unavailable for the active storage backend, returns `{ mode: "proxy" }`.
 */
export async function POST(request: Request) {
  try {
    const session = await requireSession();
    const rawBody = await request.json().catch(() => null);
    const parsed = initSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: "بيانات الرفع غير صالحة" }, { status: 400 });
    }

    const { kind, mimeType, byteSize, filename, durationSec = 0, turnstileToken } = parsed.data;

    const turnstileOk = await verifyTurnstileToken(turnstileToken ?? null, getClientIp(request));
    if (!turnstileOk) {
      return NextResponse.json({ error: "فشل التحقق الأمني" }, { status: 400 });
    }

    const settings = await getLiveSiteSettings();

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

    const normalizedMime = mimeType.toLowerCase().split(";")[0]?.trim() || "";
    const isAudio = kind === "voice_note";

    if (normalizedMime === "image/svg+xml" || (filename || "").toLowerCase().endsWith(".svg")) {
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
    if (byteSize <= 0 || byteSize > maxBytes) {
      return NextResponse.json(
        {
          error: isAudio
            ? "حجم الملف الصوتي كبير جداً (الحد الأقصى 4MB)"
            : "حجم الصورة كبير جداً (الحد الأقصى 1.5MB)",
        },
        { status: 400 }
      );
    }

    if (isAudio && durationSec > settings.quotas.maxVoiceDurationSec + 3) {
      return NextResponse.json(
        { error: `المدة القصوى للتسجيل الصوتي ${settings.quotas.maxVoiceDurationSec} ثانية` },
        { status: 400 }
      );
    }

    const ext = MIME_TO_EXT[normalizedMime] || (isAudio ? "webm" : "webp");
    const storageKey = `uploads/${session.userId}/${generateUuid()}.${ext}`;

    const target = await createDirectUploadTarget(storageKey);
    if (!target) {
      return NextResponse.json({ mode: "proxy" });
    }

    const clampedDuration =
      isAudio && durationSec > 0
        ? Math.min(Math.round(durationSec), settings.quotas.maxVoiceDurationSec)
        : null;

    const ticket = createUploadTicket({
      userId: session.userId,
      storageKey,
      kind: kind as MediaKind,
      mimeType: normalizedMime,
      durationSec: clampedDuration,
    });

    return NextResponse.json({
      mode: target.mode,
      signedUrl: target.signedUrl,
      cacheControl: target.cacheControl,
      contentType: normalizedMime,
      ticket,
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "يجب تسجيل الدخول أولاً لرفع الملفات" }, { status: 401 });
    }
    console.error("[api/media/direct-upload] init error:", err);
    return NextResponse.json({ mode: "proxy" });
  }
}

/**
 * Step 2: Verify the directly-uploaded object (16-byte magic-byte check + real byteSize)
 * and register it in `gift_media`. Deletes the uploaded object if validation fails.
 */
export async function PUT(request: Request) {
  try {
    const session = await requireSession();
    const rawBody = await request.json().catch(() => null);
    const parsed = finalizeSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
    }

    const ticket = verifyUploadTicket(parsed.data.ticket, session.userId);
    if (!ticket) {
      return NextResponse.json({ error: "انتهت صلاحية جلسة الرفع، أعد المحاولة" }, { status: 400 });
    }

    const inspected = await inspectUploadedMediaObject(ticket.storageKey);
    if (!inspected) {
      return NextResponse.json(
        { error: "لم يتم العثور على الملف المرفوع، أعد المحاولة" },
        { status: 400 }
      );
    }

    const isAudio = ticket.kind === "voice_note";
    const maxBytes = isAudio ? APP_CONFIG.quotas.maxVoiceBytes : APP_CONFIG.quotas.maxPhotoBytes;

    if (inspected.byteSize <= 0 || inspected.byteSize > maxBytes) {
      await deleteMediaObjects([ticket.storageKey]).catch(() => {});
      return NextResponse.json(
        {
          error: isAudio
            ? "حجم الملف الصوتي كبير جداً (الحد الأقصى 4MB)"
            : "حجم الصورة كبير جداً (الحد الأقصى 1.5MB)",
        },
        { status: 400 }
      );
    }

    if (!verifyMagicBytes(inspected.headBytes, ticket.mimeType)) {
      await deleteMediaObjects([ticket.storageKey]).catch(() => {});
      return NextResponse.json(
        { error: "محتوى الملف لا يطابق صيغته الحقيقية" },
        { status: 400 }
      );
    }

    const media = await dbRepo.createMedia({
      giftId: null,
      ownerId: session.userId,
      kind: ticket.kind,
      storageKey: ticket.storageKey,
      mimeType: ticket.mimeType,
      byteSize: inspected.byteSize,
      durationSec: ticket.durationSec,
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
          previewUrl: getDirectMediaUrlIfSafe(media) || `/api/media/${media.id}`,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "يجب تسجيل الدخول أولاً لرفع الملفات" }, { status: 401 });
    }
    console.error("[api/media/direct-upload] finalize error:", err);
    return NextResponse.json({ error: "فشل تأكيد رفع الملف، حاول مرة أخرى" }, { status: 500 });
  }
}
