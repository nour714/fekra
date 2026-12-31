import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { APP_CONFIG, isProductionRuntime } from "@/lib/config";
import { dbRepo } from "@/lib/db";
import { buildRecipientGiftView, isTimeCapsuleLocked } from "@/lib/gift-view";
import {
  createUnlockCookieValue,
  getClientIp,
  getUnlockCookieName,
  getViewedCookieName,
  hashClientIp,
  hashGiftViewer,
  verifySecretWord,
} from "@/lib/security";
import { unlockSchema } from "@/lib/validation";

type RouteCtx = { params: Promise<{ token: string }> };

const NO_CACHE_HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
};

const VIEWED_COOKIE_MAX_AGE_SEC = 60 * 60 * 24 * 365; // 1 year

export async function POST(request: Request, ctx: RouteCtx) {
  try {
    const { token } = await ctx.params;
    const gift = await dbRepo.getGiftByTokenOrSlug(token);
    const session = await getSession();
    const isOwner = Boolean(
      gift && session && (session.userId === gift.userId || session.role === "admin")
    );

    if (!gift || gift.status === "deleted" || (gift.status !== "active" && !isOwner)) {
      return NextResponse.json({ error: "الهدية غير متاحة" }, { status: 404 });
    }

    if (!isOwner && isTimeCapsuleLocked(gift)) {
      return NextResponse.json(
        { error: "الهدية ما زالت محفوظة في الكبسولة الزمنية" },
        { status: 403 }
      );
    }

    const cookieStore = await cookies();
    const viewedCookieName = getViewedCookieName(gift.id);
    const alreadyViewedByCookie = cookieStore.get(viewedCookieName)?.value === "1";

    const recordViewIfNeeded = async (res: NextResponse) => {
      if (!isOwner && gift.status === "active" && !alreadyViewedByCookie) {
        const viewerHash = hashGiftViewer(gift.id, {
          userId: session?.userId,
          ip: getClientIp(request),
          userAgent: request.headers.get("user-agent"),
        });
        await dbRepo.recordUniqueGiftView(gift.id, viewerHash).catch(() => false);
        res.cookies.set(viewedCookieName, "1", {
          httpOnly: true,
          sameSite: "lax",
          secure: isProductionRuntime(),
          path: "/",
          maxAge: VIEWED_COOKIE_MAX_AGE_SEC,
        });
      }
    };

    if (!gift.secretWordHash) {
      const view = await buildRecipientGiftView(gift);
      const res = NextResponse.json({ ok: true, gift: view }, { headers: NO_CACHE_HEADERS });
      await recordViewIfNeeded(res);
      return res;
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = unlockSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "اكتب كلمة السر" },
        { status: 400 }
      );
    }

    const ipHash = hashClientIp(getClientIp(request));
    const sinceIso = new Date(
      Date.now() - APP_CONFIG.quotas.passwordLockWindowMinutes * 60_000
    ).toISOString();

    const recentAttempts = await dbRepo.countRecentPasswordAttempts(gift.id, ipHash, sinceIso);
    if (recentAttempts >= APP_CONFIG.quotas.maxPasswordAttempts) {
      return NextResponse.json(
        {
          error: `تجاوزت عدد المحاولات المسموح. انتظر ${APP_CONFIG.quotas.passwordLockWindowMinutes} دقيقة وجرّب تاني.`,
        },
        { status: 429 }
      );
    }

    const matched = verifySecretWord(parsed.data.secretWord, gift.secretWordHash);
    if (!matched) {
      await dbRepo.recordPasswordAttempt(gift.id, ipHash);
      const remaining = Math.max(0, APP_CONFIG.quotas.maxPasswordAttempts - (recentAttempts + 1));
      return NextResponse.json(
        {
          error:
            remaining > 0
              ? `كلمة السر غير صحيحة — متبقي ${remaining} محاولات`
              : `كلمة السر غير صحيحة — حاول بعد ${APP_CONFIG.quotas.passwordLockWindowMinutes} دقيقة`,
          remainingAttempts: remaining,
        },
        { status: 401 }
      );
    }

    await dbRepo.clearPasswordAttempts(gift.id, ipHash);

    const view = await buildRecipientGiftView(gift);
    const cookieVal = createUnlockCookieValue(gift.id, gift.secretWordHash);
    const res = NextResponse.json({ ok: true, gift: view }, { headers: NO_CACHE_HEADERS });
    await recordViewIfNeeded(res);
    res.cookies.set(getUnlockCookieName(gift.id), cookieVal, {
      httpOnly: true,
      sameSite: "lax",
      secure: isProductionRuntime(),
      path: "/",
      maxAge: APP_CONFIG.quotas.unlockSessionMaxAgeSec,
    });
    return res;
  } catch (err) {
    console.error("[api/g/unlock] unexpected error:", err);
    return NextResponse.json(
      { error: "حدث خطأ مؤقت أثناء فتح الهدية، حاول مرة أخرى" },
      { status: 500 }
    );
  }
}
