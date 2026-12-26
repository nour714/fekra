import { NextResponse } from "next/server";
import { APP_CONFIG } from "@/lib/config";
import { dbRepo } from "@/lib/db";
import { notifyAdminNewReport } from "@/lib/notifications";
import { getClientIp, hashClientIp, verifyTurnstileToken } from "@/lib/security";
import { reportSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const rawBody = await request.json().catch(() => null);
  const parsed = reportSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات البلاغ غير صالحة" }, { status: 400 });
  }

  const ip = getClientIp(request);
  const turnstileOk = await verifyTurnstileToken(parsed.data.turnstileToken, ip);
  if (!turnstileOk) {
    return NextResponse.json({ error: "فشل التحقق الأمني" }, { status: 400 });
  }

  const ipHash = hashClientIp(ip);
  const hourAgo = new Date(Date.now() - 3600_000).toISOString();
  const count = await dbRepo.countRecentReportsByIp(ipHash, hourAgo);
  if (count >= APP_CONFIG.quotas.maxReportsPerIpPerHour) {
    return NextResponse.json({ error: "تم إرسال عدة بلاغات مؤخراً، جرّب لاحقاً" }, { status: 429 });
  }

  const gift = await dbRepo.getGiftByTokenOrSlug(parsed.data.giftToken);
  if (!gift || gift.status === "deleted") {
    return NextResponse.json({ error: "الهدية غير موجودة" }, { status: 404 });
  }

  await dbRepo.createReport({
    giftId: gift.id,
    reason: parsed.data.reason,
    note: parsed.data.note,
    ipHash,
  });

  await notifyAdminNewReport({
    giftSenderName: gift.senderName,
    reason: parsed.data.reason,
    note: parsed.data.note,
  });

  return NextResponse.json({ ok: true }, { status: 201 });
}
