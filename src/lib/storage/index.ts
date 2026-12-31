import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectsCommand,
} from "@aws-sdk/client-s3";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { del as blobDel, get as blobGet, put as blobPut } from "@vercel/blob";
import { cookies } from "next/headers";
import fs from "node:fs/promises";
import path from "node:path";
import {
  allowLocalDevStorage,
  getSupabaseStorageBucket,
  hasR2Config,
  hasSupabaseStorageConfig,
  hasVercelBlobConfig,
  isProductionRuntime,
} from "../config";

const LOCAL_STORAGE_ROOT = path.resolve(process.cwd(), ".local-data", "media");
const SUPABASE_FETCH_TIMEOUT_MS = 10_000;
const VERCEL_BLOB_FETCH_TIMEOUT_MS = 5_000;
const VERCEL_BLOB_SUSPENDED_COOLDOWN_MS = 10 * 60_000;

let r2Client: S3Client | null = null;
let vercelBlobSuspendedUntil = 0;

function isVercelBlobCircuitOpen(): boolean {
  return Date.now() < vercelBlobSuspendedUntil;
}

function tripVercelBlobCircuit(): void {
  vercelBlobSuspendedUntil = Date.now() + VERCEL_BLOB_SUSPENDED_COOLDOWN_MS;
}

function parseVercelBlobStoreId(token: string): string | null {
  const parts = token.split("_");
  const storeId = parts[3]?.trim();
  return storeId || null;
}

function getR2Client(): { client: S3Client; bucket: string } {
  if (!hasR2Config()) {
    throw new Error("Cloudflare R2 credentials are missing.");
  }
  if (!r2Client) {
    r2Client = new S3Client({
      region: "auto",
      endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID!,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
      },
    });
  }
  return { client: r2Client, bucket: process.env.R2_BUCKET_NAME! };
}

async function createSupabaseStorageClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (serviceRoleKey) {
    return createClient(url, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  try {
    const cookieStore = await cookies();
    return createServerClient(url, anonKey, {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }>) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Ignored outside mutable cookie contexts
          }
        },
      },
    });
  } catch {
    return createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
}

function encodeStoragePath(key: string): string {
  return key
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

function assertSafeKey(key: string): string {
  const cleaned = key.replace(/\\/g, "/");
  if (!cleaned || cleaned.includes("..") || path.isAbsolute(cleaned)) {
    throw new Error("Invalid storage key.");
  }
  return cleaned;
}

function sliceBufferForRange(fileBuf: Buffer, rangeHeader: string | null): GetMediaResult {
  const total = fileBuf.byteLength;
  if (rangeHeader) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
    if (match) {
      const start = match[1] ? Number(match[1]) : 0;
      const end = match[2] ? Math.min(total - 1, Number(match[2])) : total - 1;
      if (start >= 0 && end >= start && start < total) {
        const slice = fileBuf.subarray(start, end + 1);
        const stream = new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(new Uint8Array(slice));
            controller.close();
          },
        });
        return {
          body: stream,
          contentLength: slice.byteLength,
          contentRange: `bytes ${start}-${end}/${total}`,
          status: 206,
        };
      }
    }
  }

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new Uint8Array(fileBuf));
      controller.close();
    },
  });
  return {
    body: stream,
    contentLength: total,
    status: 200,
  };
}

async function fetchFromSupabaseStorage(
  safeKey: string,
  rangeHeader: string | null,
  totalKnownSize?: number
): Promise<GetMediaResult | null> {
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!.replace(/\/+$/, "");
  const bucket = encodeURIComponent(getSupabaseStorageBucket());
  const encodedKey = encodeStoragePath(safeKey);
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  const targetUrl = serviceRoleKey
    ? `${baseUrl}/storage/v1/object/${bucket}/${encodedKey}`
    : `${baseUrl}/storage/v1/object/public/${bucket}/${encodedKey}`;

  const reqHeaders: Record<string, string> = {};
  if (serviceRoleKey) {
    reqHeaders.Authorization = `Bearer ${serviceRoleKey}`;
    reqHeaders.apikey = serviceRoleKey;
  }
  if (rangeHeader) {
    reqHeaders.Range = rangeHeader;
  }

  const res = await fetch(targetUrl, {
    method: "GET",
    headers: reqHeaders,
    cache: "no-store",
    signal: AbortSignal.timeout(SUPABASE_FETCH_TIMEOUT_MS),
  });

  if (res.status === 404 || res.status === 400) {
    await res.body?.cancel().catch(() => {});
    return null;
  }

  if (!res.ok || !res.body) {
    await res.body?.cancel().catch(() => {});
    throw new Error(`Supabase Storage fetch failed with HTTP ${res.status}`);
  }

  const headerLength = Number(res.headers.get("content-length"));
  const contentLength =
    Number.isFinite(headerLength) && headerLength > 0 ? headerLength : totalKnownSize ?? 0;
  const contentRange = res.headers.get("content-range") || undefined;

  return {
    body: res.body as ReadableStream<Uint8Array>,
    contentLength,
    contentRange,
    status: res.status === 206 || Boolean(contentRange) ? 206 : 200,
  };
}

async function fetchFromVercelBlobSafe(
  safeKey: string,
  rangeHeader: string | null,
  totalKnownSize?: number
): Promise<GetMediaResult | null> {
  if (isVercelBlobCircuitOpen()) {
    return null;
  }

  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  const storeId = token ? parseVercelBlobStoreId(token) : null;

  // Prefer direct fetch with explicit timeout + response.body cancellation on non-200
  // because @vercel/blob's get() throws on 403 without draining/cancelling response.body,
  // which leaks undici handles and causes 300s Fluid Compute timeouts when a store is suspended.
  if (token && storeId) {
    const encodedKey = encodeStoragePath(safeKey);
    const blobUrl = `https://${storeId}.private.blob.vercel-storage.com/${encodedKey}`;
    try {
      const res = await fetch(blobUrl, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
        signal: AbortSignal.timeout(VERCEL_BLOB_FETCH_TIMEOUT_MS),
      });

      if (res.status === 403) {
        await res.body?.cancel().catch(() => {});
        tripVercelBlobCircuit();
        return null;
      }

      if (res.status === 404) {
        await res.body?.cancel().catch(() => {});
        return null;
      }

      if (!res.ok || !res.body) {
        await res.body?.cancel().catch(() => {});
        return null;
      }

      if (rangeHeader) {
        const arrayBuf = await res.arrayBuffer();
        return sliceBufferForRange(Buffer.from(arrayBuf), rangeHeader);
      }

      const headerLength = Number(res.headers.get("content-length"));
      const contentLength =
        Number.isFinite(headerLength) && headerLength > 0 ? headerLength : totalKnownSize ?? 0;

      return {
        body: res.body as ReadableStream<Uint8Array>,
        contentLength,
        status: 200,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (
        msg.includes("403") ||
        msg.includes("404") ||
        msg.includes("suspended") ||
        msg.includes("Timeout") ||
        msg.includes("aborted")
      ) {
        if (msg.includes("403") || msg.includes("suspended")) {
          tripVercelBlobCircuit();
        }
        return null;
      }
      throw err;
    }
  }

  try {
    const res = await blobGet(safeKey, {
      access: "private",
      abortSignal: AbortSignal.timeout(VERCEL_BLOB_FETCH_TIMEOUT_MS),
    });
    if (!res || res.statusCode !== 200 || !res.stream) return null;
    if (rangeHeader) {
      // Media items are capped <= 4MB; buffering for exact HTTP 206 byte range guarantees iOS Safari audio seek
      const arrayBuf = await new Response(res.stream).arrayBuffer();
      return sliceBufferForRange(Buffer.from(arrayBuf), rangeHeader);
    }
    return {
      body: res.stream as ReadableStream<Uint8Array>,
      contentLength: res.blob.size ?? totalKnownSize ?? 0,
      status: 200,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    // Do not crash with unhandled 500 when a legacy Vercel Blob store is suspended or missing an object
    if (
      msg.includes("403") ||
      msg.includes("404") ||
      msg.includes("suspended") ||
      msg.includes("Timeout") ||
      msg.includes("aborted")
    ) {
      if (msg.includes("403") || msg.includes("suspended")) {
        tripVercelBlobCircuit();
      }
      return null;
    }
    throw err;
  }
}

export interface PutMediaParams {
  key: string;
  body: Buffer;
  contentType: string;
}

export interface GetMediaResult {
  body: ReadableStream<Uint8Array>;
  contentLength: number;
  contentRange?: string;
  status: 200 | 206;
}

export function getSupabasePublicMediaUrl(key: string): string | null {
  if (!hasSupabaseStorageConfig()) return null;
  const safeKey = assertSafeKey(key);
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!.replace(/\/+$/, "");
  const bucket = encodeURIComponent(getSupabaseStorageBucket());
  const encodedKey = encodeStoragePath(safeKey);
  return `${baseUrl}/storage/v1/object/public/${bucket}/${encodedKey}`;
}

// Timestamp when production switched primary media uploads from legacy Vercel Blob to Supabase Storage.
// Every media row created on/after this timestamp resides in Supabase Storage and can be served directly
// without passing through Vercel CDN/Functions.
const SUPABASE_MIGRATION_CUTOFF_MS = Date.parse("2026-12-30T23:30:00Z");

/**
 * Synchronous direct public CDN URL helper for already-authorized gift/builder views.
 * Never returns a direct URL for `payment_receipt`, local dev storage, or pre-migration legacy Blob files.
 */
export function getDirectMediaUrlIfSafe(media: {
  kind: string;
  storageKey: string;
  createdAt?: string;
}): string | null {
  if (media.kind === "payment_receipt") return null;

  if (hasR2Config()) {
    const publicBase = process.env.R2_PUBLIC_BASE_URL?.trim().replace(/\/+$/, "");
    if (!publicBase) return null;
    return `${publicBase}/${encodeStoragePath(assertSafeKey(media.storageKey))}`;
  }

  const supabasePublicUrl = getSupabasePublicMediaUrl(media.storageKey);
  if (!supabasePublicUrl) return null;

  if (hasVercelBlobConfig() && media.createdAt) {
    const createdMs = Date.parse(media.createdAt);
    if (Number.isFinite(createdMs) && createdMs < SUPABASE_MIGRATION_CUTOFF_MS) {
      return null;
    }
  }

  return supabasePublicUrl;
}

/**
 * Resolves a direct CDN URL for a media object so browsers download bytes directly
 * from storage instead of proxying megabytes through Vercel Serverless Functions.
 *
 * Uses a zero-body HEAD probe for Supabase Storage so legacy objects (e.g. Vercel Blob)
 * or private buckets fall back cleanly to the server proxy without breaking any image.
 */
export async function resolveDirectMediaUrl(key: string): Promise<string | null> {
  if (hasR2Config()) {
    const publicBase = process.env.R2_PUBLIC_BASE_URL?.trim().replace(/\/+$/, "");
    if (!publicBase) return null;
    const safeKey = assertSafeKey(key);
    return `${publicBase}/${encodeStoragePath(safeKey)}`;
  }

  const supabasePublicUrl = getSupabasePublicMediaUrl(key);
  if (!supabasePublicUrl) return null;

  try {
    const headRes = await fetch(supabasePublicUrl, {
      method: "HEAD",
      cache: "no-store",
      signal: AbortSignal.timeout(4_000),
    });
    if (headRes.ok) {
      return supabasePublicUrl;
    }
    return null;
  } catch {
    return null;
  }
}

export interface DirectUploadTarget {
  mode: "supabase_signed";
  signedUrl: string;
  cacheControl: string;
}

/**
 * Generates a short-lived signed upload URL for direct browser -> Supabase Storage uploads
 * so uploaded image/audio bytes bypass Vercel Serverless Functions completely (0 bytes FOT).
 * Returns null when another backend (R2, local dev, Vercel Blob) is active so the caller falls back cleanly.
 */
export async function createDirectUploadTarget(key: string): Promise<DirectUploadTarget | null> {
  if (hasR2Config() || !hasSupabaseStorageConfig()) {
    return null;
  }
  const safeKey = assertSafeKey(key);
  try {
    const supabase = await createSupabaseStorageClient();
    const { data, error } = await supabase.storage
      .from(getSupabaseStorageBucket())
      .createSignedUploadUrl(safeKey, { upsert: true });
    if (error || !data?.signedUrl) {
      return null;
    }
    return {
      mode: "supabase_signed",
      signedUrl: data.signedUrl,
      cacheControl: "31536000",
    };
  } catch {
    return null;
  }
}

/**
 * Reads only the first 16 bytes + total size of an uploaded Supabase Storage object
 * so the server can enforce file size limits and magic-byte validation using ~16 bytes of transfer.
 */
export async function inspectUploadedMediaObject(
  key: string
): Promise<{ byteSize: number; headBytes: Uint8Array } | null> {
  if (!hasSupabaseStorageConfig()) return null;
  const safeKey = assertSafeKey(key);
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!.replace(/\/+$/, "");
  const bucket = encodeURIComponent(getSupabaseStorageBucket());
  const encodedKey = encodeStoragePath(safeKey);
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  const targetUrl = serviceRoleKey
    ? `${baseUrl}/storage/v1/object/${bucket}/${encodedKey}`
    : `${baseUrl}/storage/v1/object/public/${bucket}/${encodedKey}`;

  const reqHeaders: Record<string, string> = { Range: "bytes=0-15" };
  if (serviceRoleKey) {
    reqHeaders.Authorization = `Bearer ${serviceRoleKey}`;
    reqHeaders.apikey = serviceRoleKey;
  }

  const res = await fetch(targetUrl, {
    method: "GET",
    headers: reqHeaders,
    cache: "no-store",
    signal: AbortSignal.timeout(SUPABASE_FETCH_TIMEOUT_MS),
  });

  if (res.status === 404 || res.status === 400) {
    await res.body?.cancel().catch(() => {});
    return null;
  }
  if (!res.ok) {
    await res.body?.cancel().catch(() => {});
    throw new Error(`Supabase object inspection failed with HTTP ${res.status}`);
  }

  const buf = new Uint8Array(await res.arrayBuffer());
  const headBytes = buf.subarray(0, 16);

  let byteSize = buf.byteLength;
  const contentRange = res.headers.get("content-range");
  if (contentRange) {
    const match = /\/(\d+)$/.exec(contentRange.trim());
    if (match) {
      const parsedTotal = Number(match[1]);
      if (Number.isFinite(parsedTotal) && parsedTotal > 0) {
        byteSize = parsedTotal;
      }
    }
  } else {
    const headerLen = Number(res.headers.get("content-length"));
    if (Number.isFinite(headerLen) && headerLen > 0) {
      byteSize = headerLen;
    }
  }

  return { byteSize, headBytes };
}

export async function putMediaObject(params: PutMediaParams): Promise<void> {
  const key = assertSafeKey(params.key);
  if (hasR2Config()) {
    const { client, bucket } = getR2Client();
    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: params.body,
        ContentType: params.contentType,
        CacheControl: "private, max-age=86400",
      })
    );
    return;
  }

  if (hasSupabaseStorageConfig()) {
    const supabase = await createSupabaseStorageClient();
    const { error } = await supabase.storage
      .from(getSupabaseStorageBucket())
      .upload(key, params.body, {
        contentType: params.contentType,
        cacheControl: "31536000",
        upsert: true,
      });
    if (error) {
      throw new Error(`Supabase Storage upload failed: ${error.message}`);
    }
    return;
  }

  if (hasVercelBlobConfig()) {
    await blobPut(key, params.body, {
      access: "private",
      contentType: params.contentType,
      addRandomSuffix: false,
      allowOverwrite: true,
    });
    return;
  }

  if (allowLocalDevStorage() && !isProductionRuntime()) {
    const fullPath = path.join(LOCAL_STORAGE_ROOT, key);
    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, params.body);
    return;
  }

  throw new Error("Storage is not configured. Configure Cloudflare R2, Supabase Storage, or Vercel Blob.");
}

export async function getMediaObject(
  key: string,
  rangeHeader: string | null,
  totalKnownSize?: number
): Promise<GetMediaResult | null> {
  const safeKey = assertSafeKey(key);

  if (hasR2Config()) {
    const { client, bucket } = getR2Client();
    try {
      const res = await client.send(
        new GetObjectCommand({
          Bucket: bucket,
          Key: safeKey,
          Range: rangeHeader || undefined,
        })
      );
      if (!res.Body) return null;
      const webStream = res.Body.transformToWebStream() as ReadableStream<Uint8Array>;
      const contentLength = res.ContentLength ?? totalKnownSize ?? 0;
      const contentRange = res.ContentRange;
      return {
        body: webStream,
        contentLength,
        contentRange,
        status: contentRange ? 206 : 200,
      };
    } catch (err: unknown) {
      const statusCode = (err as { $metadata?: { httpStatusCode?: number } })?.$metadata?.httpStatusCode;
      if (statusCode === 404) return null;
      throw err;
    }
  }

  if (hasSupabaseStorageConfig()) {
    const supaResult = await fetchFromSupabaseStorage(safeKey, rangeHeader, totalKnownSize);
    if (supaResult) return supaResult;

    // Fallback for legacy objects uploaded to Vercel Blob before switching to Supabase Storage
    if (hasVercelBlobConfig()) {
      return fetchFromVercelBlobSafe(safeKey, rangeHeader, totalKnownSize);
    }
    return null;
  }

  if (hasVercelBlobConfig()) {
    return fetchFromVercelBlobSafe(safeKey, rangeHeader, totalKnownSize);
  }

  if (allowLocalDevStorage() && !isProductionRuntime()) {
    const fullPath = path.join(LOCAL_STORAGE_ROOT, safeKey);
    try {
      const fileBuf = await fs.readFile(fullPath);
      return sliceBufferForRange(fileBuf, rangeHeader);
    } catch {
      return null;
    }
  }

  throw new Error("Storage is not configured. Configure Cloudflare R2, Supabase Storage, or Vercel Blob.");
}

export async function deleteMediaObject(key: string): Promise<void> {
  await deleteMediaObjects([key]);
}

export async function deleteMediaObjects(keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  const safeKeys = keys.map(assertSafeKey);
  if (hasR2Config()) {
    const { client, bucket } = getR2Client();
    await client.send(
      new DeleteObjectsCommand({
        Bucket: bucket,
        Delete: {
          Objects: safeKeys.map((Key) => ({ Key })),
          Quiet: true,
        },
      })
    );
    return;
  }

  if (hasSupabaseStorageConfig()) {
    try {
      const supabase = await createSupabaseStorageClient();
      const bucket = getSupabaseStorageBucket();
      const BATCH_SIZE = 100;
      const chunks: string[][] = [];
      for (let i = 0; i < safeKeys.length; i += BATCH_SIZE) {
        chunks.push(safeKeys.slice(i, i + BATCH_SIZE));
      }
      // Run chunks in bounded parallel groups of 4 to stay fast within serverless timeouts
      for (let i = 0; i < chunks.length; i += 4) {
        await Promise.allSettled(
          chunks.slice(i, i + 4).map((chunk) => supabase.storage.from(bucket).remove(chunk))
        );
      }
    } catch {
      // Best-effort delete; do not fail user gift deletion on storage cleanup error
    }

    if (hasVercelBlobConfig() && !isVercelBlobCircuitOpen()) {
      try {
        await blobDel(safeKeys, {
          abortSignal: AbortSignal.timeout(VERCEL_BLOB_FETCH_TIMEOUT_MS),
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes("403") || msg.includes("suspended")) {
          tripVercelBlobCircuit();
        }
        // Ignore if legacy Vercel Blob store is suspended or object is absent
      }
    }
    return;
  }

  if (hasVercelBlobConfig() && !isVercelBlobCircuitOpen()) {
    try {
      await blobDel(safeKeys);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes("403") || msg.includes("suspended")) {
        tripVercelBlobCircuit();
      }
      // Ignore if Vercel Blob store is suspended
    }
    return;
  }

  if (allowLocalDevStorage() && !isProductionRuntime()) {
    await Promise.all(
      safeKeys.map((k) => fs.rm(path.join(LOCAL_STORAGE_ROOT, k), { force: true }))
    );
  }
}
