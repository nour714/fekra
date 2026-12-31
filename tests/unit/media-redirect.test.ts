import { afterEach, describe, expect, it, vi } from "vitest";
import { getSupabasePublicMediaUrl, resolveDirectMediaUrl } from "@/lib/storage";

describe("direct media CDN redirect resolution", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("builds a properly encoded Supabase public storage URL", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abc123.supabase.co/");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-key");
    vi.stubEnv("SUPABASE_STORAGE_BUCKET", "gift-media");

    expect(getSupabasePublicMediaUrl("uploads/user-1/photo 1.webp")).toBe(
      "https://abc123.supabase.co/storage/v1/object/public/gift-media/uploads/user-1/photo%201.webp"
    );
  });

  it("returns direct Supabase URL when HEAD probe succeeds (200)", async () => {
    vi.stubEnv("R2_ACCOUNT_ID", "");
    vi.stubEnv("R2_ACCESS_KEY_ID", "");
    vi.stubEnv("R2_SECRET_ACCESS_KEY", "");
    vi.stubEnv("R2_BUCKET_NAME", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abc123.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-key");
    vi.stubEnv("SUPABASE_STORAGE_BUCKET", "gift-media");

    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    vi.stubGlobal("fetch", fetchMock);

    const url = await resolveDirectMediaUrl("uploads/u1/img.webp");
    expect(url).toBe(
      "https://abc123.supabase.co/storage/v1/object/public/gift-media/uploads/u1/img.webp"
    );
    expect(fetchMock).toHaveBeenCalledWith(
      "https://abc123.supabase.co/storage/v1/object/public/gift-media/uploads/u1/img.webp",
      expect.objectContaining({ method: "HEAD" })
    );
  });

  it("returns null to fall back cleanly when HEAD probe returns 404 (e.g. legacy Vercel Blob)", async () => {
    vi.stubEnv("R2_ACCOUNT_ID", "");
    vi.stubEnv("R2_ACCESS_KEY_ID", "");
    vi.stubEnv("R2_SECRET_ACCESS_KEY", "");
    vi.stubEnv("R2_BUCKET_NAME", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abc123.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-key");

    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 404 });
    vi.stubGlobal("fetch", fetchMock);

    const url = await resolveDirectMediaUrl("uploads/u1/legacy.webp");
    expect(url).toBeNull();
  });

  it("returns null when Supabase Storage is not configured (local dev store)", async () => {
    vi.stubEnv("R2_ACCOUNT_ID", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");

    expect(await resolveDirectMediaUrl("uploads/u1/local.webp")).toBeNull();
  });
});
