import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
} from "@aws-sdk/client-s3";
import { del as blobDel, get as blobGet, put as blobPut } from "@vercel/blob";
import fs from "node:fs/promises";
import path from "node:path";
import {
  allowLocalDevStorage,
  hasR2Config,
  hasVercelBlobConfig,
  isProductionRuntime,
} from "../config";

const LOCAL_STORAGE_ROOT = path.resolve(process.cwd(), ".local-data", "media");

let r2Client: S3Client | null = null;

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
        CacheControl: "private, max-age=300",
      })
    );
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

  throw new Error("Storage is not configured. Configure Vercel Blob or Cloudflare R2.");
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

  if (hasVercelBlobConfig()) {
    const res = await blobGet(safeKey, { access: "private" });
    if (!res || res.statusCode !== 200 || !res.stream) return null;
    if (rangeHeader) {
      // Media items are capped <= 2.5MB; buffering for exact HTTP 206 byte range guarantees iOS Safari audio seek
      const arrayBuf = await new Response(res.stream).arrayBuffer();
      return sliceBufferForRange(Buffer.from(arrayBuf), rangeHeader);
    }
    return {
      body: res.stream as ReadableStream<Uint8Array>,
      contentLength: res.blob.size ?? totalKnownSize ?? 0,
      status: 200,
    };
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

  throw new Error("Storage is not configured. Configure Vercel Blob or Cloudflare R2.");
}

export async function deleteMediaObject(key: string): Promise<void> {
  const safeKey = assertSafeKey(key);
  if (hasR2Config()) {
    const { client, bucket } = getR2Client();
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: safeKey }));
    return;
  }

  if (hasVercelBlobConfig()) {
    await blobDel(safeKey);
    return;
  }

  if (allowLocalDevStorage() && !isProductionRuntime()) {
    const fullPath = path.join(LOCAL_STORAGE_ROOT, safeKey);
    await fs.rm(fullPath, { force: true });
    return;
  }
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

  if (hasVercelBlobConfig()) {
    await blobDel(safeKeys);
    return;
  }

  if (allowLocalDevStorage() && !isProductionRuntime()) {
    await Promise.all(
      safeKeys.map((k) => fs.rm(path.join(LOCAL_STORAGE_ROOT, k), { force: true }))
    );
  }
}
