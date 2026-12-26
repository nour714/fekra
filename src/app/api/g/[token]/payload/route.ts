import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { dbRepo } from "@/lib/db";
import { buildRecipientGiftView, isTimeCapsuleLocked } from "@/lib/gift-view";
import { getUnlockCookieName, verifyUnlockCookieValue } from "@/lib/security";

type RouteCtx = { params: Promise<{ token: string }> };

export async function GET(_request: Request, ctx: RouteCtx) {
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

  if (!isOwner && gift.secretWordHash) {
    const cookieStore = await cookies();
    const cookieVal = cookieStore.get(getUnlockCookieName(gift.id))?.value;
    const valid = verifyUnlockCookieValue(cookieVal, gift.id, gift.secretWordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "يجب إدخال كلمة السر أولاً", reason: "secret_required" },
        { status: 403 }
      );
    }
  }

  if (!isOwner && gift.status === "active") {
    await dbRepo.incrementGiftViews(gift.id).catch(() => undefined);
  }

  const view = await buildRecipientGiftView(gift);
  return NextResponse.json(
    { gift: view },
    {
      headers: {
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex, nofollow, noarchive",
      },
    }
  );
}
