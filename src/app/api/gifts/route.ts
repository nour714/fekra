import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { dbRepo } from "@/lib/db";
import {
  generatePublicToken,
  getClientIp,
  hashSecretWord,
  safeExternalUrl,
  verifyTurnstileToken,
} from "@/lib/security";
import { isEffectiveFreePromoActive, isEffectiveGiftFreeForUser } from "@/lib/site-settings";
import { getLiveSiteSettings } from "@/lib/site-settings-server";
import { createGiftSchema } from "@/lib/validation";

export async function GET() {
  try {
    const session = await requireSession();
    const [gifts, usedCount, settings] = await Promise.all([
      dbRepo.listGiftsByUser(session.userId),
      dbRepo.countUserUsedFreeGiftQuota(session.userId),
      getLiveSiteSettings(),
    ]);
    // Never expose secretWordHash to client
    const safeGifts = gifts.map(({ secretWordHash, ...rest }) => ({
      ...rest,
      hasSecretWord: Boolean(secretWordHash),
    }));
    const isAdmin = session.role === "admin";
    return NextResponse.json({
      gifts: safeGifts,
      isAdmin,
      pricing: {
        templatePriceEgp: settings.pricing.templatePriceEgp,
        freePromoActive: isEffectiveFreePromoActive(settings),
        freePromoEndsAt: settings.pricing.freePromoEndsAt,
        freePromoEligible: isAdmin || isEffectiveGiftFreeForUser(settings, usedCount),
      },
    });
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

    const isAdmin = session.role === "admin";
    const settings = await getLiveSiteSettings();
    if (settings.content.maintenanceEnabled && !isAdmin) {
      return NextResponse.json(
        { error: settings.content.maintenanceMessage || "الموقع في وضع صيانة مؤقت حالياً." },
        { status: 503 }
      );
    }

    const [usedCount, prepaidState] = await Promise.all([
      dbRepo.countUserUsedFreeGiftQuota(session.userId),
      dbRepo.getUserPrepaidOrderState(session.userId),
    ]);
    const qualifiesForFree = isAdmin || isEffectiveGiftFreeForUser(settings, usedCount);
    const hasPaidCredit = prepaidState.approvedCreditsCount > 0;
    const wantsActive = data.status === "active";

    // Strict pay-first gate: unpaid users without free eligibility cannot create gifts (not even drafts)
    if (!isAdmin && !hasPaidCredit && !qualifiesForFree) {
      return NextResponse.json(
        {
          error: prepaidState.pendingOrder
            ? "إيصال التحويل قيد المراجعة حالياً — لا يمكن إنشاء الهدية قبل تأكيد الإدارة."
            : "يجب إتمام التحويل وتأكيد الإدارة أولاً قبل إنشاء الهدية.",
          requiresPayment: true,
          amountEgp: settings.pricing.templatePriceEgp,
          checkoutUrl: "/checkout",
        },
        { status: 402 }
      );
    }

    if (wantsActive && !isAdmin) {
      const activeCount = await dbRepo.countActiveGiftsByUser(session.userId);
      if (activeCount >= settings.quotas.maxActiveGiftsPerUser) {
        return NextResponse.json(
          {
            error: `وصلت للحد الأقصى للهدايا النشطة حالياً (${settings.quotas.maxActiveGiftsPerUser} هدايا). احذف هدية قديمة لإنشاء واحدة جديدة.`,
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

    const baseGiftInput = {
      userId: session.userId,
      templateId: data.templateId,
      publicToken: generatePublicToken(),
      customSlug: cleanSlug,
      locale: "ar" as const,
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
    };

    let gift;
    if (isAdmin) {
      gift = await dbRepo.createGift({
        ...baseGiftInput,
        status: wantsActive ? "active" : "draft",
        tier: "free",
        currency: null,
        publishedAt: wantsActive ? new Date().toISOString() : null,
      });
    } else if (hasPaidCredit) {
      // Atomically claim the oldest approved prepaid order and activate the gift immediately
      const created = await dbRepo.createGiftWithPrepaidOrder(baseGiftInput);
      if (!created) {
        return NextResponse.json(
          {
            error: "لم يعد لديك رصيد مدفوع متاح — يرجى إتمام التحويل أولاً.",
            requiresPayment: true,
            amountEgp: settings.pricing.templatePriceEgp,
            checkoutUrl: "/checkout",
          },
          { status: 402 }
        );
      }
      gift = created.gift;
    } else if (qualifiesForFree) {
      if (!wantsActive) {
        gift = await dbRepo.createGift({
          ...baseGiftInput,
          status: "draft",
          tier: "free",
          currency: null,
          publishedAt: null,
        });
      } else if (settings.pricing.templatePriceEgp <= 0) {
        gift = await dbRepo.createGift({
          ...baseGiftInput,
          status: "active",
          tier: "free",
          currency: null,
          publishedAt: new Date().toISOString(),
        });
      } else {
        // Atomically claim a permanent free-gift slot; reject with 402 if exhausted by a parallel race
        const created = await dbRepo.createGiftWithFreeQuotaStrict(
          baseGiftInput,
          settings.pricing.freePromoGiftsPerUser
        );
        if (!created) {
          return NextResponse.json(
            {
              error: "تم استهلاك هديتك المجانية — يرجى إتمام التحويل أولاً لإنشاء هدية جديدة.",
              requiresPayment: true,
              amountEgp: settings.pricing.templatePriceEgp,
              checkoutUrl: "/checkout",
            },
            { status: 402 }
          );
        }
        gift = created;
      }
    } else {
      return NextResponse.json(
        {
          error: "يجب إتمام التحويل وتأكيد الإدارة أولاً قبل إنشاء الهدية.",
          requiresPayment: true,
          amountEgp: settings.pricing.templatePriceEgp,
          checkoutUrl: "/checkout",
        },
        { status: 402 }
      );
    }

    const requiresPayment = gift.status === "pending_payment";

    // Attach uploaded media owned by this user
    const mediaIds = new Set<string>();
    sanitizedPayload.photos.forEach((p) => mediaIds.add(p.mediaId));
    if (sanitizedPayload.voiceNoteMediaId) mediaIds.add(sanitizedPayload.voiceNoteMediaId);
    if (sanitizedPayload.scratchImageMediaId) mediaIds.add(sanitizedPayload.scratchImageMediaId);
    await dbRepo.attachMediaToGift(session.userId, gift.id, Array.from(mediaIds));

    const { secretWordHash: _hidden, ...safeGift } = gift;
    return NextResponse.json(
      {
        gift: { ...safeGift, hasSecretWord: Boolean(_hidden) },
        requiresPayment,
        amountEgp: requiresPayment ? settings.pricing.templatePriceEgp : 0,
        checkoutUrl: requiresPayment ? `/checkout/${gift.id}` : null,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "يجب تسجيل الدخول أولاً" }, { status: 401 });
    }
    console.error("[api/gifts] POST error:", err);
    return NextResponse.json({ error: "تعذّر حفظ الهدية حالياً" }, { status: 500 });
  }
}
