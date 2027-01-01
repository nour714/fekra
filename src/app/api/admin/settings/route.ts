import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { siteSettingsSchema } from "@/lib/site-settings";
import { getLiveSiteSettings, saveLiveSiteSettings } from "@/lib/site-settings-server";

export async function GET() {
  try {
    const session = await requireSession();
    if (session.role !== "admin") {
      return NextResponse.json({ error: "غير مصرّح" }, { status: 403 });
    }
    const settings = await getLiveSiteSettings({ bypassCache: true });
    return NextResponse.json({ settings });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "يجب تسجيل الدخول" }, { status: 401 });
    }
    return NextResponse.json({ error: "تعذّر تحميل إعدادات الموقع" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const session = await requireSession();
    if (session.role !== "admin") {
      return NextResponse.json({ error: "غير مصرّح" }, { status: 403 });
    }
    const rawBody = await request.json().catch(() => null);
    const parsed = siteSettingsSchema.safeParse(rawBody?.settings ?? rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "بيانات الإعدادات غير صالحة",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const saved = await saveLiveSiteSettings(parsed.data, session.userId);
    revalidatePath("/");
    revalidatePath("/create");
    revalidatePath("/checkout");
    revalidatePath("/dashboard");
    revalidatePath("/demo", "layout");
    revalidatePath("/occasions", "layout");
    return NextResponse.json({ ok: true, settings: saved });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "يجب تسجيل الدخول" }, { status: 401 });
    }
    console.error("[api/admin/settings] save error:", err);
    return NextResponse.json({ error: "فشل حفظ إعدادات الموقع" }, { status: 500 });
  }
}
