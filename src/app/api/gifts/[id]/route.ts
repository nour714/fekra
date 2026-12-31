import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { dbRepo } from "@/lib/db";
import { findRemovedGiftMedia } from "@/lib/media-cleanup";
import { hashSecretWord, safeExternalUrl } from "@/lib/security";
import { isEffectiveGiftFreeForUser } from "@/lib/site-settings";
import { getLiveSiteSettings } from "@/lib/site-settings-server";
import { deleteMediaObjects, getDirectMediaUrlIfSafe } from "@/lib/storage";
import { hasGiftNameMutation, updateGiftSchema } from "@/lib/validation";

type RouteCtx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: RouteCtx) {
  try {
    const session = await requireSession();
    const { id } = await ctx.params;
    const gift = await dbRepo.getGiftById(id);
    if (!gift || gift.status === "deleted") {
      return NextResponse.json({ error: "الهدية غير موجودة" }, { status: 404 });
    }
    if (gift.userId !== session.userId && session.role !== "admin") {
      return NextResponse.json({ error: "غير مصرّح لك بالوصول" }, { status: 403 });
    }
    const media = await dbRepo.listMediaByGiftId(gift.id);
    const { secretWordHash, ...rest } = gift;
    return NextResponse.json({
      gift: {
        ...rest,
        hasSecretWord: Boolean(secretWordHash),
        media: media.map((m) => ({
          id: m.id,
          kind: m.kind,
          mimeType: m.mimeType,
          byteSize: m.byteSize,
          durationSec: m.durationSec,
          url:
            getDirectMediaUrlIfSafe(m) ||
            `/api/media/${m.id}?gift=${encodeURIComponent(gift.publicToken)}`,
        })),
      },
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "يجب تسجيل الدخول أولاً" }, { status: 401 });
    }
    return NextResponse.json({ error: "تعذّر تحميل الهدية" }, { status: 500 });
  }
}

export async function PATCH(request: Request, ctx: RouteCtx) {
  try {
    const session = await requireSession();
    const { id } = await ctx.params;
    const gift = await dbRepo.getGiftById(id);
    if (!gift || gift.status === "deleted") {
      return NextResponse.json({ error: "الهدية غير موجودة" }, { status: 404 });
    }
    if (gift.userId !== session.userId && session.role !== "admin") {
      return NextResponse.json({ error: "غير مصرّح لك بتعديل هذه الهدية" }, { status: 403 });
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = updateGiftSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "البيانات غير صالحة" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (hasGiftNameMutation(gift, data)) {
      return NextResponse.json(
        { error: "لا يمكن تعديل اسم المرسل أو اسم المستلم بعد إنشاء الهدية" },
        { status: 400 }
      );
    }

    if (data.clearSecretWord && gift.customSlug) {
      return NextResponse.json(
        { error: "لا يمكن إزالة كلمة السر أثناء استخدام رابط مخصص" },
        { status: 400 }
      );
    }

    const settings = await getLiveSiteSettings();
    const patch: Parameters<typeof dbRepo.updateGift>[1] = {};
    if (data.templateId !== undefined) patch.templateId = data.templateId;
    if (data.senderGender !== undefined) patch.senderGender = data.senderGender;
    if (data.recipientGender !== undefined) patch.recipientGender = data.recipientGender;
    if (data.secretWordHint !== undefined) patch.secretWordHint = data.secretWordHint?.trim() || null;
    if (data.songRef !== undefined) patch.songRef = data.songRef || null;
    if (data.unlockAt !== undefined) {
      patch.unlockAt = data.unlockAt ? new Date(data.unlockAt).toISOString() : null;
    }
    if (data.status !== undefined) {
      // Prevent bypassing payment verification or admin suspension via PATCH
      if (gift.status === "pending_payment" && data.status === "active" && session.role !== "admin") {
        // Keep pending_payment until admin approves receipt
      } else if (gift.status === "suspended" && session.role !== "admin") {
        // Keep suspended until admin restores it
      } else if (gift.status === "draft" && data.status === "active" && session.role !== "admin") {
        const usedCount = await dbRepo.countUserUsedFreeGiftQuota(session.userId);
        const claimedFree =
          settings.pricing.templatePriceEgp <= 0
            ? true
            : isEffectiveGiftFreeForUser(settings, usedCount)
              ? await dbRepo.claimFreeGiftSlot(
                  session.userId,
                  settings.pricing.freePromoGiftsPerUser
                )
              : false;
        if (claimedFree) {
          patch.status = "active";
          patch.tier = "free";
          patch.currency = null;
          patch.publishedAt = new Date().toISOString();
        } else {
          patch.status = "pending_payment";
          patch.tier = "basic";
          patch.currency = "EGP";
        }
      } else {
        patch.status = data.status;
        if (data.status === "active" && !gift.publishedAt) {
          patch.publishedAt = new Date().toISOString();
        }
      }
    }
    if (data.clearSecretWord) {
      patch.secretWordHash = null;
      patch.secretWordHint = null;
    } else if (data.secretWord && data.secretWord.trim()) {
      patch.secretWordHash = hashSecretWord(data.secretWord.trim());
    }
    let removedMediaIds: string[] = [];
    let removedStorageKeys: string[] = [];

    if (data.payload !== undefined) {
      const sanitizedPayload = {
        ...data.payload,
        externalSongUrl: safeExternalUrl(data.payload.externalSongUrl),
      };
      patch.payload = sanitizedPayload;
      const mediaIds = new Set<string>();
      sanitizedPayload.photos.forEach((p) => mediaIds.add(p.mediaId));
      if (sanitizedPayload.voiceNoteMediaId) mediaIds.add(sanitizedPayload.voiceNoteMediaId);
      if (sanitizedPayload.scratchImageMediaId) mediaIds.add(sanitizedPayload.scratchImageMediaId);

      const currentlyAttached = await dbRepo.listMediaByGiftId(gift.id);
      const removed = findRemovedGiftMedia(currentlyAttached, mediaIds);
      removedMediaIds = removed.map((m) => m.id);
      removedStorageKeys = removed.map((m) => m.storageKey);

      await dbRepo.attachMediaToGift(gift.userId, gift.id, Array.from(mediaIds));
    }

    const updated = await dbRepo.updateGift(gift.id, patch);
    if (!updated) {
      return NextResponse.json({ error: "تعذّر التحديث" }, { status: 500 });
    }

    if (removedMediaIds.length > 0) {
      await dbRepo.deleteMediaByIds(removedMediaIds);
      await deleteMediaObjects(removedStorageKeys);
    }
    const { secretWordHash, ...rest } = updated;
    const requiresPayment = updated.status === "pending_payment";
    return NextResponse.json({
      gift: { ...rest, hasSecretWord: Boolean(secretWordHash) },
      requiresPayment,
      amountEgp: requiresPayment ? settings.pricing.templatePriceEgp : 0,
      checkoutUrl: requiresPayment ? `/checkout/${updated.id}` : null,
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "يجب تسجيل الدخول أولاً" }, { status: 401 });
    }
    return NextResponse.json({ error: "تعذّر تعديل الهدية" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, ctx: RouteCtx) {
  try {
    const session = await requireSession();
    const { id } = await ctx.params;
    const gift = await dbRepo.getGiftById(id);
    if (!gift) {
      return NextResponse.json({ error: "الهدية غير موجودة" }, { status: 404 });
    }
    if (gift.userId !== session.userId && session.role !== "admin") {
      return NextResponse.json({ error: "غير مصرّح لك بحذف هذه الهدية" }, { status: 403 });
    }

    const storageKeys = await dbRepo.deleteGiftHard(gift.id);
    await deleteMediaObjects(storageKeys);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "يجب تسجيل الدخول أولاً" }, { status: 401 });
    }
    return NextResponse.json({ error: "تعذّر حذف الهدية" }, { status: 500 });
  }
}
