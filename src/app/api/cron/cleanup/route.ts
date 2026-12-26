import { NextResponse } from "next/server";
import { dbRepo } from "@/lib/db";
import { timingSafeStringEqual } from "@/lib/security";
import { deleteMediaObjects } from "@/lib/storage";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization") || "";
  if (!secret || !timingSafeStringEqual(authHeader, `Bearer ${secret}`)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const cutoffIso = new Date(Date.now() - 24 * 3600_000).toISOString();
  const orphans = await dbRepo.listOrphanMediaOlderThan(cutoffIso);
  if (orphans.length > 0) {
    await deleteMediaObjects(orphans.map((o) => o.storageKey));
    await dbRepo.deleteMediaByIds(orphans.map((o) => o.id));
  }

  return NextResponse.json({ ok: true, deletedOrphans: orphans.length });
}
