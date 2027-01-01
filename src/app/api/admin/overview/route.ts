import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSession } from "@/lib/auth";
import { runStorageCleanup } from "@/lib/cleanup";
import { dbRepo } from "@/lib/db";
import { deleteMediaObjects } from "@/lib/storage";

export const maxDuration = 30;

const adminActionSchema = z.object({
  action: z.enum([
    "suspend_gift",
    "restore_gift",
    "delete_gift",
    "cleanup_abandoned",
    "cleanup_abandoned_now",
    "resolve_report",
    "approve_order",
    "reject_order",
    "reject_and_delete_order",
  ]),
  giftId: z.string().uuid().optional(),
  reportId: z.string().uuid().optional(),
  orderId: z.string().uuid().optional(),
  adminNote: z.string().trim().max(300).optional(),
});

export async function GET() {
  try {
    const session = await requireSession();
    if (session.role !== "admin") {
      return NextResponse.json({ error: "غير مصرّح" }, { status: 403 });
    }
    const overview = await dbRepo.getAdminOverview();
    return NextResponse.json(overview);
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "يجب تسجيل الدخول" }, { status: 401 });
    }
    return NextResponse.json({ error: "تعذّر تحميل الإحصائيات" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await requireSession();
    if (session.role !== "admin") {
      return NextResponse.json({ error: "غير مصرّح" }, { status: 403 });
    }
    const body = await request.json().catch(() => null);
    const parsed = adminActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
    }

    const { action, giftId, reportId, orderId, adminNote } = parsed.data;
    if (action === "suspend_gift" && giftId) {
      await dbRepo.updateGift(giftId, { status: "suspended" });
    } else if (action === "restore_gift" && giftId) {
      await dbRepo.updateGift(giftId, { status: "active" });
    } else if (action === "delete_gift" && giftId) {
      const keys = await dbRepo.deleteGiftHard(giftId);
      await deleteMediaObjects(keys);
    } else if (action === "cleanup_abandoned") {
      const cleanup = await runStorageCleanup();
      return NextResponse.json({ ok: true, cleanup });
    } else if (action === "cleanup_abandoned_now") {
      const cleanup = await runStorageCleanup(0, { orphanMinAgeMinutes: 15 });
      return NextResponse.json({ ok: true, cleanup });
    } else if (action === "resolve_report" && reportId) {
      await dbRepo.updateReportStatus(reportId, "resolved");
    } else if (action === "approve_order" && orderId) {
      await dbRepo.reviewOrder(orderId, "approved", adminNote);
    } else if (action === "reject_order" && orderId) {
      await dbRepo.reviewOrder(orderId, "rejected", adminNote || "يرجى إعادة رفع إيصال تحويل واضح");
    } else if (action === "reject_and_delete_order" && orderId) {
      const order = await dbRepo.getOrderById(orderId);
      if (!order) {
        return NextResponse.json({ error: "الطلب غير موجود" }, { status: 404 });
      }
      if (order.giftId) {
        const gift = await dbRepo.getGiftById(order.giftId);
        if (order.status === "approved" || gift?.status === "active") {
          return NextResponse.json(
            { error: "تم تفعيل هذه الهدية بالفعل ولا يمكن حذفها من طلبات المراجعة" },
            { status: 409 }
          );
        }
        const keys = await dbRepo.deleteGiftHard(order.giftId);
        await deleteMediaObjects(keys);
      } else {
        if (order.status === "approved") {
          return NextResponse.json(
            { error: "تم تأكيد هذا التحويل بالفعل ولا يمكن حذفه من طلبات المراجعة" },
            { status: 409 }
          );
        }
        const keys = await dbRepo.deleteOrderHard(order.id);
        await deleteMediaObjects(keys);
      }
    } else {
      return NextResponse.json({ error: "معاملات ناقصة" }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "يجب تسجيل الدخول" }, { status: 401 });
    }
    console.error("[api/admin/overview] PATCH error:", err);
    const detail = err instanceof Error ? err.message.slice(0, 140) : "";
    return NextResponse.json(
      { error: detail ? `فشل تنفيذ الإجراء (${detail})` : "فشل تنفيذ الإجراء" },
      { status: 500 }
    );
  }
}
