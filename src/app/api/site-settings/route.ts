import { NextResponse } from "next/server";
import { getLiveSiteSettings } from "@/lib/site-settings-server";

export async function GET() {
  const settings = await getLiveSiteSettings();
  return NextResponse.json(
    { settings },
    {
      headers: {
        "Cache-Control": "public, max-age=15, stale-while-revalidate=30",
      },
    }
  );
}
