import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { dbRepo } from "@/lib/db";
import { isTimeCapsuleLocked } from "@/lib/gift-view";
import { getUnlockCookieName, verifyUnlockCookieValue } from "@/lib/security";

type RouteCtx = { params: Promise<{ token: string }> };

export async function GET(_request: Request, ctx: RouteCtx) {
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
  let isUnlocked = !hasSecretWord || isOwner;

  if (hasSecretWord && !isUnlocked) {
    const cookieStore = await cookies();
    const unlockCookie = cookieStore.get(getUnlockCookieName(gift.id))?.value;
    isUnlocked = verifyUnlockCookieValue(unlockCookie, gift.id, gift.secretWordHash!);
  }

  // Strictly safe metadata only — NEVER leaks names, messages, or media while locked/capsuled
  return NextResponse.json({
    status: gift.status,
    templateId: gift.templateId,
    senderGender: gift.senderGender,
    recipientGender: gift.recipientGender,
    isCapsuleLocked: capsuleLocked,
    unlockAt: capsuleLocked ? gift.unlockAt : null,
    hasSecretWord,
    secretWordHint: hasSecretWord && !capsuleLocked ? gift.secretWordHint : null,
    isUnlocked: !capsuleLocked && isUnlocked,
    isOwnerPreview: isOwner,
  });
}
