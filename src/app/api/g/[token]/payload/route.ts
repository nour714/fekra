import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { isProductionRuntime } from "@/lib/config";
import { dbRepo } from "@/lib/db";
import { buildRecipientGiftView, isTimeCapsuleLocked } from "@/lib/gift-view";
import {
  getClientIp,
  getUnlockCookieName,
  getViewedCookieName,
  hashGiftViewer,
  verifyUnlockCookieValue,
} from "@/lib/security";

type RouteCtx = { params: Promise<{ token: string }> };

const VIEWED_COOKIE_MAX_AGE_SEC = 60 * 60 * 24 * 365; // 1 year

export async function GET(request: Request, ctx: RouteCtx) {
  const { token } = await ctx.params;
  const gift = await dbRepo.getGiftByTokenOrSlug(token);
  if (!gift || gift.status === "deleted") {
    return NextResponse.json({ error: "الهدية غير موجودة" }, { status: 404 });
  }

  const session = await getSession();
  const isOwner = Boolean(session && (session.userId === gift.userId || session.role === "admin"));

  if (gift.status !== "active" && !isOwner) {
    return NextResponse.json({ error: "الهدية غير متاحة حالياً", reason: gift.status }, { status: 403 });
  }

  if (!isOwner && isTimeCapsuleLocked(gift)) {
    return NextResponse.json(
      { error: "لم يحن موعد فتح الكبسولة الزمنية بعد", reason: "capsule_locked", unlockAt: gift.unlockAt },
      { status: 403 }
    );
  }

  const cookieStore = await cookies();

  if (gift.secretWordHash) {
    const cookieVal = cookieStore.get(getUnlockCookieName(gift.id))?.value;
    const valid = verifyUnlockCookieValue(cookieVal, gift.id, gift.secretWordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "يجب إدخال كلمة السر أولاً", reason: "secret_required" },
        { status: 403 }
      );
    }
  }

  const viewedCookieName = getViewedCookieName(gift.id);
  const alreadyViewedByCookie = cookieStore.get(viewedCookieName)?.value === "1";
  let shouldSetViewedCookie = false;

  if (!isOwner && gift.status === "active" && !alreadyViewedByCookie) {
    const viewerHash = hashGiftViewer(gift.id, {
      userId: session?.userId,
      ip: getClientIp(request),
      userAgent: request.headers.get("user-agent"),
    });
    await dbRepo.recordUniqueGiftView(gift.id, viewerHash).catch(() => false);
    shouldSetViewedCookie = true;
  }

  const view = await buildRecipientGiftView(gift);
  const res = NextResponse.json(
    { gift: view },
    {
      headers: {
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex, nofollow, noarchive",
      },
    }
  );

  if (shouldSetViewedCookie) {
    res.cookies.set(viewedCookieName, "1", {
      httpOnly: true,
      sameSite: "lax",
      secure: isProductionRuntime(),
      path: "/",
      maxAge: VIEWED_COOKIE_MAX_AGE_SEC,
    });
  }

  return res;
}
