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
    return NextResponse.json({ status: "not_found" }, { status: 404 });
  }

  const session = await getSession();
  const isOwner = Boolean(session && (session.userId === gift.userId || session.role === "admin"));

  if (gift.status !== "active" && !isOwner) {
    return NextResponse.json({ status: gift.status }, { status: 403 });
  }

  const capsuleLocked = !isOwner && isTimeCapsuleLocked(gift);
  const hasSecretWord = Boolean(gift.secretWordHash);
  const cookieStore = await cookies();

  // Always enforce the secret-word gate whenever a password is set — even for the owner —
  // so testing or sharing from the creator's device never opens the card without the password.
  let isUnlocked = !hasSecretWord;

  if (hasSecretWord && !isUnlocked) {
    const unlockCookie = cookieStore.get(getUnlockCookieName(gift.id))?.value;
    isUnlocked = verifyUnlockCookieValue(unlockCookie, gift.id, gift.secretWordHash!);
  }

  const fullyUnlocked = !capsuleLocked && isUnlocked;

  // Strictly safe metadata only when locked/capsuled — NEVER leaks names, messages, or media.
  if (!fullyUnlocked) {
    return NextResponse.json(
      {
        status: gift.status,
        templateId: gift.templateId,
        senderGender: gift.senderGender,
        recipientGender: gift.recipientGender,
        isCapsuleLocked: capsuleLocked,
        unlockAt: capsuleLocked ? gift.unlockAt : null,
        hasSecretWord,
        secretWordHint: hasSecretWord && !capsuleLocked ? gift.secretWordHint : null,
        isUnlocked: false,
        isOwnerPreview: isOwner,
      },
      {
        headers: {
          "Cache-Control": "private, no-store",
          "X-Robots-Tag": "noindex, nofollow, noarchive",
        },
      }
    );
  }

  // Already unlocked: include gift payload inline to avoid a redundant 2nd Vercel request (/payload)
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
    {
      status: gift.status,
      templateId: gift.templateId,
      senderGender: gift.senderGender,
      recipientGender: gift.recipientGender,
      isCapsuleLocked: false,
      unlockAt: null,
      hasSecretWord,
      secretWordHint: hasSecretWord ? gift.secretWordHint : null,
      isUnlocked: true,
      isOwnerPreview: isOwner,
      gift: view,
    },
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
