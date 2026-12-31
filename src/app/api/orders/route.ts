import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { dbRepo } from "@/lib/db";
import { notifyAdminNewOrder } from "@/lib/notifications";
import { getLiveSiteSettings } from "@/lib/site-settings-server";
import { createOrderSchema } from "@/lib/validation";

export async function GET(request: Request) {
  try {
    const session = await requireSession();
    const { searchParams } = new URL(request.url);
    const giftId = searchParams.get("giftId");
    if (!giftId) {
      return NextResponse.json({ error: "معرّف الهدية مطلوب" }, { status: 400 });
    }

    const gift = await dbRepo.getGiftById(giftId);
    if (!gift || gift.status === "deleted") {
      return NextResponse.json({ error: "الهدية غير موجودة" }, { status: 404 });
    }
    if (gift.userId !== session.userId && session.role !== "admin") {
      return NextResponse.json({ error: "غير مصرّح" }, { status: 403 });
    }

    const [order, settings] = await Promise.all([
      dbRepo.getLatestOrderByGiftId(gift.id),
      getLiveSiteSettings(),
    ]);
    return NextResponse.json({
      gift: {
        id: gift.id,
        status: gift.status,
        publicToken: gift.publicToken,
        customSlug: gift.customSlug,
        recipientName: gift.recipientName,
        senderName: gift.senderName,
        templateId: gift.templateId,
      },
      order: order
        ? {
            ...order,
            receiptUrl: `/api/media/${order.receiptMediaId}`,
          }
        : null,
      amountEgp: settings.pricing.templatePriceEgp,
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "يجب تسجيل الدخول أولاً" }, { status: 401 });
    }
    return NextResponse.json({ error: "تعذّر تحميل حالة الطلب" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireSession();
    const rawBody = await request.json().catch(() => null);
    const parsed = createOrderSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "بيانات التحويل غير مكتملة" },
        { status: 400 }
      );
    }

    const { giftId, provider, receiptMediaId, senderRef } = parsed.data;
    const gift = await dbRepo.getGiftById(giftId);
    if (!gift || gift.status === "deleted") {
      return NextResponse.json({ error: "الهدية غير موجودة" }, { status: 404 });
    }
    if (gift.userId !== session.userId) {
      return NextResponse.json({ error: "غير مصرّح" }, { status: 403 });
    }
    if (gift.status === "active") {
      return NextResponse.json({ error: "هذه الهدية مفعّلة بالفعل" }, { status: 400 });
    }

    const media = await dbRepo.getMediaById(receiptMediaId);
    if (!media || media.ownerId !== session.userId || media.kind !== "payment_receipt") {
      return NextResponse.json({ error: "إيصال التحويل غير صالح، أعد رفعه" }, { status: 400 });
    }

    // Prevent duplicate pending_review submissions for the same gift
    const existing = await dbRepo.getLatestOrderByGiftId(gift.id);
    if (existing && existing.status === "pending_review") {
      return NextResponse.json(
        { error: "تم استلام إيصال تحويل لهذه الهدية بالفعل وهو قيد المراجعة" },
        { status: 409 }
      );
    }

    await dbRepo.attachMediaToGift(session.userId, gift.id, [media.id]);
    if (gift.status !== "pending_payment") {
      await dbRepo.updateGift(gift.id, { status: "pending_payment" });
    }

    const settings = await getLiveSiteSettings();
    const order = await dbRepo.createOrder({
      userId: session.userId,
      giftId: gift.id,
      amountEgp: settings.pricing.templatePriceEgp,
      provider,
      senderRef: senderRef || null,
      receiptMediaId: media.id,
    });

    await notifyAdminNewOrder({
      orderId: order.id,
      senderName: gift.senderName,
      recipientName: gift.recipientName,
      templateId: gift.templateId,
      amountEgp: order.amountEgp,
      provider: order.provider,
      senderRef: order.senderRef,
      userEmail: session.email,
    });

    return NextResponse.json(
      {
        order: {
          ...order,
          receiptUrl: `/api/media/${order.receiptMediaId}`,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "يجب تسجيل الدخول أولاً" }, { status: 401 });
    }
    return NextResponse.json({ error: "تعذّر تسجيل إيصال التحويل" }, { status: 500 });
  }
}
