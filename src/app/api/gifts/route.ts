import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { APP_CONFIG } from "@/lib/config";
import { dbRepo } from "@/lib/db";
import {
  generatePublicToken,
  getClientIp,
  hashSecretWord,
  safeExternalUrl,
  verifyTurnstileToken,
} from "@/lib/security";
import { createGiftSchema } from "@/lib/validation";

export async function GET() {
  try {
    const session = await requireSession();
    const gifts = await dbRepo.listGiftsByUser(session.userId);
    // Never expose secretWordHash to client
    const safeGifts = gifts.map(({ secretWordHash, ...rest }) => ({
      ...rest,
      hasSecretWord: Boolean(secretWordHash),
    }));
    return NextResponse.json({ gifts: safeGifts });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "يجب تسجيل الدخول أولاً" }, { status: 401 });
    }
    return NextResponse.json({ error: "تعذّر تحميل الهدايا" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireSession();
    const rawBody = await request.json().catch(() => null);
    const parsed = createGiftSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "البيانات المدخلة غير صالحة",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const ip = getClientIp(request);
    const turnstileOk = await verifyTurnstileToken(data.turnstileToken, ip);
    if (!turnstileOk) {
      return NextResponse.json({ error: "فشل التحقق الأمني، أعد المحاولة" }, { status: 400 });
    }

    if (data.status === "active") {
      const activeCount = await dbRepo.countActiveGiftsByUser(session.userId);
      if (activeCount >= APP_CONFIG.quotas.maxActiveGiftsPerUser) {
        return NextResponse.json(
          {
            error: `وصلت للحد الأقصى للهدايا النشطة خلال البيتا (${APP_CONFIG.quotas.maxActiveGiftsPerUser} هدايا). احذف هدية قديمة لإنشاء واحدة جديدة.`,
          },
          { status: 429 }
        );
      }
    }

    const cleanSlug = data.customSlug?.trim().toLowerCase() || null;
    if (cleanSlug) {
      const taken = await dbRepo.isSlugTaken(cleanSlug);
      if (taken) {
        return NextResponse.json({ error: "هذا الرابط المخصص محجوز بالفعل، اختر اسماً آخر" }, { status: 409 });
      }
    }

    const secretWord = data.secretWord?.trim() || "";
    const secretWordHash = secretWord ? hashSecretWord(secretWord) : null;
    const unlockAt = data.unlockAt ? new Date(data.unlockAt).toISOString() : null;

    // Enforce safe generic OG preview when locked by secret word or future capsule
    const isProtected = Boolean(secretWordHash) || Boolean(unlockAt && new Date(unlockAt) > new Date());
    const safePreview =
      isProtected || !data.publicPreviewTitle?.trim()
        ? "وصلتك هدية خاصة 💌 — اضغط لفتحها"
        : data.publicPreviewTitle.trim();

    const sanitizedPayload = {
      ...data.payload,
      externalSongUrl: safeExternalUrl(data.payload.externalSongUrl),
    };

    const gift = await dbRepo.createGift({
      userId: session.userId,
      templateId: data.templateId,
      publicToken: generatePublicToken(),
      customSlug: cleanSlug,
      status: data.status,
      tier: "free",
      currency: null,
      locale: "ar",
      senderGender: data.senderGender,
      recipientGender: data.recipientGender,
      senderName: data.senderName,
      recipientName: data.recipientName,
      publicPreviewTitle: safePreview,
      secretWordHash,
      secretWordHint: data.secretWordHint?.trim() || null,
      unlockAt,
      payload: sanitizedPayload,
      songRef: data.songRef || null,
      expiresAt: null,
      publishedAt: data.status === "active" ? new Date().toISOString() : null,
    });

    // Attach uploaded media owned by this user
    const mediaIds = new Set<string>();
    sanitizedPayload.photos.forEach((p) => mediaIds.add(p.mediaId));
    if (sanitizedPayload.voiceNoteMediaId) mediaIds.add(sanitizedPayload.voiceNoteMediaId);
    if (sanitizedPayload.scratchImageMediaId) mediaIds.add(sanitizedPayload.scratchImageMediaId);
    await dbRepo.attachMediaToGift(session.userId, gift.id, Array.from(mediaIds));

    const { secretWordHash: _hidden, ...safeGift } = gift;
    return NextResponse.json(
      { gift: { ...safeGift, hasSecretWord: Boolean(_hidden) } },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "يجب تسجيل الدخول أولاً" }, { status: 401 });
    }
    return NextResponse.json({ error: "تعذّر حفظ الهدية حالياً" }, { status: 500 });
  }
}
