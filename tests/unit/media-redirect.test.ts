import { afterEach, describe, expect, it, vi } from "vitest";
import { uploadMediaFile } from "@/lib/client-upload";
import { createUploadTicket, verifyUploadTicket } from "@/lib/security";
import {
  getDirectMediaUrlIfSafe,
  getSupabasePublicMediaUrl,
  inspectUploadedMediaObject,
  resolveDirectMediaUrl,
} from "@/lib/storage";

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

  it("getDirectMediaUrlIfSafe protects receipts and pre-migration Blob files while returning direct URLs for Supabase files", () => {
    vi.stubEnv("R2_ACCOUNT_ID", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abc123.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-key");
    vi.stubEnv("SUPABASE_STORAGE_BUCKET", "gift-media");
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "vercel_blob_rw_store_secret");

    // Payment receipts MUST NEVER bypass /api/media/[id]
    expect(
      getDirectMediaUrlIfSafe({
        kind: "payment_receipt",
        storageKey: "uploads/u1/r.webp",
        createdAt: "2026-12-31T12:00:00Z",
      })
    ).toBeNull();

    // Legacy pre-migration Blob files stay on /api/media/[id] when BLOB_READ_WRITE_TOKEN is set
    expect(
      getDirectMediaUrlIfSafe({
        kind: "photo",
        storageKey: "uploads/u1/old.webp",
        createdAt: "2026-12-29T10:00:00Z",
      })
    ).toBeNull();

    // Post-migration Supabase files return direct CDN URL directly (0 Vercel CDN requests)
    expect(
      getDirectMediaUrlIfSafe({
        kind: "photo",
        storageKey: "uploads/u1/new.webp",
        createdAt: "2026-12-31T12:00:00Z",
      })
    ).toBe("https://abc123.supabase.co/storage/v1/object/public/gift-media/uploads/u1/new.webp");
  });
});

describe("direct upload tickets & 16-byte inspection", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("issues and verifies HMAC-signed upload tickets scoped to userId", () => {
    const userId = "11111111-1111-4111-8111-111111111111";
    const otherUserId = "22222222-2222-4222-8222-222222222222";
    const ticket = createUploadTicket({
      userId,
      storageKey: `uploads/${userId}/file.webp`,
      kind: "photo",
      mimeType: "image/webp",
      durationSec: null,
    });

    const verified = verifyUploadTicket(ticket, userId);
    expect(verified).not.toBeNull();
    expect(verified?.storageKey).toBe(`uploads/${userId}/file.webp`);
    expect(verified?.mimeType).toBe("image/webp");

    // Wrong user or tampered signature must fail
    expect(verifyUploadTicket(ticket, otherUserId)).toBeNull();
    expect(verifyUploadTicket(ticket + "x", userId)).toBeNull();

    // Expired ticket must fail
    const expired = createUploadTicket(
      {
        userId,
        storageKey: `uploads/${userId}/file.webp`,
        kind: "photo",
        mimeType: "image/webp",
        durationSec: null,
      },
      -5
    );
    expect(verifyUploadTicket(expired, userId)).toBeNull();
  });

  it("inspects uploaded media using Range 0-15 and parses total byte size from Content-Range", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abc123.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-key");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");

    const webpHead = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20,
    ]);
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 206,
      headers: new Headers({ "content-range": "bytes 0-15/245678" }),
      arrayBuffer: async () => webpHead.buffer,
    });
    vi.stubGlobal("fetch", fetchMock);

    const inspected = await inspectUploadedMediaObject("uploads/u1/img.webp");
    expect(inspected?.byteSize).toBe(245678);
    expect(inspected?.headBytes.byteLength).toBe(16);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/storage/v1/object/public/gift-media/uploads/u1/img.webp"),
      expect.objectContaining({ headers: expect.objectContaining({ Range: "bytes=0-15" }) })
    );
  });

  it("uploads directly via signed URL without touching /api/media/upload proxy", async () => {
    const mediaResult = {
      id: "m-1",
      kind: "photo",
      mimeType: "image/webp",
      byteSize: 1234,
      durationSec: null,
      previewUrl: "/api/media/m-1",
    };

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          mode: "supabase_signed",
          signedUrl: "https://abc.supabase.co/storage/v1/object/upload/sign/gift-media/x?token=t",
          cacheControl: "31536000",
          contentType: "image/webp",
          ticket: "signed-ticket",
        }),
      })
      .mockResolvedValueOnce({ ok: true, status: 200 })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({ media: mediaResult }),
      });

    vi.stubGlobal("fetch", fetchMock);

    const blob = new Blob([new Uint8Array([1, 2, 3, 4])], { type: "image/webp" });
    const uploaded = await uploadMediaFile({
      blob,
      filename: "photo.webp",
      kind: "photo",
    });

    expect(uploaded).toEqual(mediaResult);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/media/direct-upload");
    expect(fetchMock.mock.calls[1]?.[0]).toContain("supabase.co/storage/v1/object/upload/sign");
    expect(fetchMock.mock.calls[2]?.[0]).toBe("/api/media/direct-upload");
  });

  it("falls back to /api/media/upload automatically when direct upload is unavailable", async () => {
    const mediaResult = {
      id: "m-2",
      kind: "photo",
      mimeType: "image/webp",
      byteSize: 1234,
      durationSec: null,
      previewUrl: "/api/media/m-2",
    };

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ mode: "proxy" }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({ media: mediaResult }),
      });

    vi.stubGlobal("fetch", fetchMock);

    const blob = new Blob([new Uint8Array([1, 2, 3, 4])], { type: "image/webp" });
    const uploaded = await uploadMediaFile({
      blob,
      filename: "photo.webp",
      kind: "photo",
    });

    expect(uploaded).toEqual(mediaResult);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1]?.[0]).toBe("/api/media/upload");
  });
});
