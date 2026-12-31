import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getSession, requireSession } from "@/lib/auth";
import { dbRepo } from "@/lib/db";
import { isTimeCapsuleLocked } from "@/lib/gift-view";
import { removeMediaIdFromPayload } from "@/lib/media-cleanup";
import { getUnlockCookieName, verifyUnlockCookieValue } from "@/lib/security";
import { deleteMediaObjects, getMediaObject, resolveDirectMediaUrl } from "@/lib/storage";

type RouteCtx = { params: Promise<{ id: string }> };

export const maxDuration = 20;

export async function GET(request: Request, ctx: RouteCtx) {
  const { id } = await ctx.params;
  const media = await dbRepo.getMediaById(id);
  if (!media) {
    return NextResponse.json({ error: "الملف غير موجود" }, { status: 404 });
  }

  const session = await getSession();
  const isOwner = Boolean(session && (session.userId === media.ownerId || session.role === "admin"));

  if (!isOwner) {
    if (media.kind === "payment_receipt") {
      return NextResponse.json({ error: "غير مصرّح" }, { status: 403 });
    }
    if (!media.giftId) {
      return NextResponse.json({ error: "غير مصرّح" }, { status: 403 });
    }
    const gift = await dbRepo.getGiftById(media.giftId);
    if (!gift || gift.status !== "active") {
      return NextResponse.json({ error: "غير متاح" }, { status: 403 });
    }
    if (isTimeCapsuleLocked(gift)) {
      return NextResponse.json({ error: "الهدية ما زالت مقفلة زمنياً" }, { status: 403 });
    }
    if (gift.secretWordHash) {
      const cookieStore = await cookies();
      const cookieVal = cookieStore.get(getUnlockCookieName(gift.id))?.value;
      if (!verifyUnlockCookieValue(cookieVal, gift.id, gift.secretWordHash)) {
        return NextResponse.json({ error: "مطلوب كلمة السر" }, { status: 403 });
      }
    }
  }

  // Redirect non-receipt gift media directly to storage CDN after passing all access checks above.
  // Keeps payment receipts strictly server-proxied and avoids burning Vercel Fast Origin Transfer.
  if (media.kind !== "payment_receipt") {
    const directUrl = await resolveDirectMediaUrl(media.storageKey);
    if (directUrl) {
      return new NextResponse(null, {
        status: 302,
        headers: {
          Location: directUrl,
          "Cache-Control": "private, max-age=3600",
          "X-Robots-Tag": "noindex, nofollow, noarchive",
          "Referrer-Policy": "no-referrer",
        },
      });
    }
  }

  const rangeHeader = request.headers.get("range");
  let result;
  try {
    result = await getMediaObject(media.storageKey, rangeHeader, media.byteSize);
  } catch (err) {
    console.error("[api/media/get] storage fetch error:", err);
    return NextResponse.json({ error: "تعذّر تحميل الملف حالياً" }, { status: 503 });
  }
  if (!result) {
    return NextResponse.json(
      { error: "الملف غير موجود" },
      {
        status: 404,
        headers: {
          "Cache-Control": "private, max-age=300",
          "X-Robots-Tag": "noindex, nofollow, noarchive",
        },
      }
    );
  }

  const headers = new Headers();
  headers.set("Content-Type", media.mimeType);
  if (result.contentLength > 0) {
    headers.set("Content-Length", String(result.contentLength));
  }
  headers.set("Accept-Ranges", "bytes");
  headers.set("Cache-Control", "private, max-age=86400, immutable");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  if (result.contentRange) {
    headers.set("Content-Range", result.contentRange);
  }

  return new NextResponse(result.body, {
    status: result.status,
    headers,
  });
}

export async function DELETE(_request: Request, ctx: RouteCtx) {
  try {
    const session = await requireSession();
    const { id } = await ctx.params;
    const media = await dbRepo.getMediaById(id);

    if (!media) {
      return NextResponse.json({ error: "الملف غير موجود" }, { status: 404 });
    }

    if (media.ownerId !== session.userId && session.role !== "admin") {
      return NextResponse.json({ error: "غير مصرّح لك بحذف هذا الملف" }, { status: 403 });
    }

    // Payment receipts are referenced by orders (ON DELETE RESTRICT) and kept for audit.
    if (media.kind === "payment_receipt") {
      return NextResponse.json(
        { error: "لا يمكن حذف إيصال التحويل بعد إرساله" },
        { status: 403 }
      );
    }

    // If the media belongs to an already-saved gift, remove its reference from gift.payload immediately
    // so there are never dangling media IDs even if the user closes the editor without saving.
    if (media.giftId) {
      const gift = await dbRepo.getGiftById(media.giftId);
      if (gift) {
        const cleaned = removeMediaIdFromPayload(gift.payload, media.id);
        if (cleaned.changed) {
          await dbRepo.updateGift(gift.id, { payload: cleaned.payload });
        }
      }
    }

    await dbRepo.deleteMediaByIds([media.id]);
    await deleteMediaObjects([media.storageKey]);

    return NextResponse.json({ ok: true, deletedId: media.id });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "يجب تسجيل الدخول أولاً" }, { status: 401 });
    }
    return NextResponse.json({ error: "تعذّر حذف الملف" }, { status: 500 });
  }
}
