import { and, asc, desc, eq, gte, inArray, isNull, lt, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import fs from "node:fs/promises";
import path from "node:path";
import {
  allowLocalDevStore,
  hasDatabaseUrl,
  isProductionRuntime,
} from "../config";
import { generateUuid } from "../security";
import type { GiftPayload } from "../validation";
import * as schema from "./schema";
import type {
  GiftMediaRecord,
  GiftRecord,
  GiftStatus,
  MediaKind,
  OrderRecord,
  OrderStatus,
  PasswordAttemptRecord,
  PaymentProviderType,
  ReportRecord,
  ReportStatus,
  UserPrepaidOrderState,
} from "./types";

function getLocalDbPath(): string {
  return process.env.FEKRA_LOCAL_DB_PATH || path.resolve(process.cwd(), ".local-data", "db.json");
}

interface LocalDbShape {
  profiles: Array<{
    id: string;
    email: string;
    role: "user" | "admin";
    displayName: string | null;
    freeGiftsUsed?: number;
    createdAt: string;
  }>;
  gifts: GiftRecord[];
  media: GiftMediaRecord[];
  attempts: PasswordAttemptRecord[];
  reports: ReportRecord[];
  orders: OrderRecord[];
  siteSettings?: unknown;
  giftViews?: Array<{ giftId: string; viewerHash: string; firstViewedAt: string }>;
}

let pgClient: ReturnType<typeof postgres> | null = null;
let drizzleDb: ReturnType<typeof drizzle<typeof schema>> | null = null;

function getPgDb() {
  if (!hasDatabaseUrl()) {
    throw new Error("DATABASE_URL is not configured.");
  }
  if (!pgClient || !drizzleDb) {
    pgClient = postgres(process.env.DATABASE_URL!, {
      prepare: false,
      max: 5,
    });
    drizzleDb = drizzle(pgClient, { schema });
  }
  return drizzleDb;
}

function shouldUseLocalStore(): boolean {
  if (hasDatabaseUrl()) return false;
  if (allowLocalDevStore() && !isProductionRuntime()) return true;
  throw new Error("Database is not configured. Provide DATABASE_URL in environment variables.");
}

async function readLocalDb(): Promise<LocalDbShape> {
  try {
    const raw = await fs.readFile(getLocalDbPath(), "utf-8");
    const parsed = JSON.parse(raw) as Partial<LocalDbShape>;
    return {
      profiles: parsed.profiles ?? [],
      gifts: parsed.gifts ?? [],
      media: parsed.media ?? [],
      attempts: parsed.attempts ?? [],
      reports: parsed.reports ?? [],
      orders: parsed.orders ?? [],
    };
  } catch {
    return { profiles: [], gifts: [], media: [], attempts: [], reports: [], orders: [] };
  }
}

async function writeLocalDb(data: LocalDbShape): Promise<void> {
  const dbPath = getLocalDbPath();
  await fs.mkdir(path.dirname(dbPath), { recursive: true });
  const tmpPath = dbPath + ".tmp";
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), "utf-8");
  await fs.rename(tmpPath, dbPath);
}

function mapGiftRow(row: typeof schema.gifts.$inferSelect): GiftRecord {
  return {
    id: row.id,
    userId: row.userId,
    templateId: row.templateId,
    publicToken: row.publicToken,
    customSlug: row.customSlug,
    status: row.status as GiftStatus,
    tier: row.tier as "free" | "basic" | "vip",
    currency: row.currency,
    locale: (row.locale as "ar" | "en") || "ar",
    senderGender: row.senderGender as GiftRecord["senderGender"],
    recipientGender: row.recipientGender as GiftRecord["recipientGender"],
    senderName: row.senderName,
    recipientName: row.recipientName,
    publicPreviewTitle: row.publicPreviewTitle,
    secretWordHash: row.secretWordHash,
    secretWordHint: row.secretWordHint,
    unlockAt: row.unlockAt ? row.unlockAt.toISOString() : null,
    payload: row.payload as GiftPayload,
    songRef: row.songRef,
    viewCount: row.viewCount,
    expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function mapMediaRow(row: typeof schema.giftMedia.$inferSelect): GiftMediaRecord {
  return {
    id: row.id,
    giftId: row.giftId,
    ownerId: row.ownerId,
    kind: row.kind as MediaKind,
    storageKey: row.storageKey,
    mimeType: row.mimeType,
    byteSize: row.byteSize,
    durationSec: row.durationSec,
    caption: row.caption,
    revealChar: row.revealChar,
    sortOrder: row.sortOrder,
    createdAt: row.createdAt.toISOString(),
  };
}

function mapOrderRow(row: typeof schema.orders.$inferSelect): OrderRecord {
  return {
    id: row.id,
    userId: row.userId,
    giftId: row.giftId ?? null,
    payerEmail: row.payerEmail ?? null,
    amountEgp: row.amountEgp,
    provider: row.provider as PaymentProviderType,
    senderRef: row.senderRef,
    receiptMediaId: row.receiptMediaId,
    status: row.status as OrderStatus,
    adminNote: row.adminNote,
    reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

export const dbRepo = {
  async ensureProfile(userId: string, email: string, role: "user" | "admin"): Promise<void> {
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      const idx = db.profiles.findIndex((p) => p.id === userId);
      if (idx === -1) {
        db.profiles.push({
          id: userId,
          email,
          role,
          displayName: email.split("@")[0] || "مستخدم",
          freeGiftsUsed: 0,
          createdAt: new Date().toISOString(),
        });
        await writeLocalDb(db);
      }
      return;
    }
    const db = getPgDb();
    await db
      .insert(schema.profiles)
      .values({ id: userId, role, displayName: email.split("@")[0] || "مستخدم" })
      .onConflictDoNothing();
  },

  async listGiftsByUser(userId: string): Promise<GiftRecord[]> {
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      return db.gifts
        .filter((g) => g.userId === userId && g.status !== "deleted")
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    const db = getPgDb();
    const rows = await db
      .select()
      .from(schema.gifts)
      .where(and(eq(schema.gifts.userId, userId), sql`${schema.gifts.status} != 'deleted'`))
      .orderBy(desc(schema.gifts.createdAt));
    return rows.map(mapGiftRow);
  },

  async countActiveGiftsByUser(userId: string): Promise<number> {
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      return db.gifts.filter((g) => g.userId === userId && g.status === "active").length;
    }
    const db = getPgDb();
    const [row] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.gifts)
      .where(and(eq(schema.gifts.userId, userId), eq(schema.gifts.status, "active")));
    return row?.count ?? 0;
  },

  async countUserPublishedOrPendingGifts(userId: string): Promise<number> {
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      return db.gifts.filter(
        (g) => g.userId === userId && (g.status === "active" || g.status === "pending_payment")
      ).length;
    }
    const db = getPgDb();
    const [row] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.gifts)
      .where(
        and(
          eq(schema.gifts.userId, userId),
          inArray(schema.gifts.status, ["active", "pending_payment"])
        )
      );
    return row?.count ?? 0;
  },

  async getProfileFreeGiftsUsed(userId: string): Promise<number> {
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      return db.profiles.find((p) => p.id === userId)?.freeGiftsUsed ?? 0;
    }
    const db = getPgDb();
    const [row] = await db
      .select({ freeGiftsUsed: schema.profiles.freeGiftsUsed })
      .from(schema.profiles)
      .where(eq(schema.profiles.id, userId))
      .limit(1);
    return row?.freeGiftsUsed ?? 0;
  },

  async countUserUsedFreeGiftQuota(userId: string): Promise<number> {
    const [persistedFreeUsed, publishedOrPending] = await Promise.all([
      this.getProfileFreeGiftsUsed(userId),
      this.countUserPublishedOrPendingGifts(userId),
    ]);
    return Math.max(persistedFreeUsed, publishedOrPending);
  },

  async claimFreeGiftSlot(userId: string, maxFree: number): Promise<boolean> {
    if (maxFree <= 0) return false;
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      const publishedOrPending = db.gifts.filter(
        (g) => g.userId === userId && (g.status === "active" || g.status === "pending_payment")
      ).length;
      let profile = db.profiles.find((p) => p.id === userId);
      if (!profile) {
        profile = {
          id: userId,
          email: "",
          role: "user",
          displayName: "مستخدم",
          freeGiftsUsed: 0,
          createdAt: new Date().toISOString(),
        };
        db.profiles.push(profile);
      }
      const currentUsed = Math.max(profile.freeGiftsUsed ?? 0, publishedOrPending);
      if (currentUsed >= maxFree) return false;
      profile.freeGiftsUsed = currentUsed + 1;
      await writeLocalDb(db);
      return true;
    }
    const db = getPgDb();
    const rows = await db
      .update(schema.profiles)
      .set({ freeGiftsUsed: sql`${schema.profiles.freeGiftsUsed} + 1` })
      .where(and(eq(schema.profiles.id, userId), lt(schema.profiles.freeGiftsUsed, maxFree)))
      .returning({ freeGiftsUsed: schema.profiles.freeGiftsUsed });
    return rows.length > 0;
  },

  async createGiftWithFreeQuota(
    input: Omit<
      GiftRecord,
      "id" | "viewCount" | "createdAt" | "updatedAt" | "status" | "tier" | "currency" | "publishedAt"
    >,
    maxFree: number
  ): Promise<{ gift: GiftRecord; usedFreeSlot: boolean }> {
    const now = new Date();
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      const publishedOrPending = db.gifts.filter(
        (g) => g.userId === input.userId && (g.status === "active" || g.status === "pending_payment")
      ).length;
      let profile = db.profiles.find((p) => p.id === input.userId);
      if (!profile) {
        profile = {
          id: input.userId,
          email: "",
          role: "user",
          displayName: "مستخدم",
          freeGiftsUsed: 0,
          createdAt: now.toISOString(),
        };
        db.profiles.push(profile);
      }
      const currentUsed = Math.max(profile.freeGiftsUsed ?? 0, publishedOrPending);
      const usedFreeSlot = maxFree > 0 && currentUsed < maxFree;
      if (usedFreeSlot) {
        profile.freeGiftsUsed = currentUsed + 1;
      }
      const record: GiftRecord = {
        ...input,
        id: generateUuid(),
        status: usedFreeSlot ? "active" : "pending_payment",
        tier: usedFreeSlot ? "free" : "basic",
        currency: usedFreeSlot ? null : "EGP",
        publishedAt: usedFreeSlot ? now.toISOString() : null,
        viewCount: 0,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      };
      db.gifts.push(record);
      await writeLocalDb(db);
      return { gift: record, usedFreeSlot };
    }

    const db = getPgDb();
    return db.transaction(async (tx) => {
      const claimedRows =
        maxFree > 0
          ? await tx
              .update(schema.profiles)
              .set({ freeGiftsUsed: sql`${schema.profiles.freeGiftsUsed} + 1` })
              .where(and(eq(schema.profiles.id, input.userId), lt(schema.profiles.freeGiftsUsed, maxFree)))
              .returning({ freeGiftsUsed: schema.profiles.freeGiftsUsed })
          : [];
      const usedFreeSlot = claimedRows.length > 0;
      const [row] = await tx
        .insert(schema.gifts)
        .values({
          userId: input.userId,
          templateId: input.templateId,
          publicToken: input.publicToken,
          customSlug: input.customSlug,
          status: usedFreeSlot ? "active" : "pending_payment",
          tier: usedFreeSlot ? "free" : "basic",
          currency: usedFreeSlot ? null : "EGP",
          locale: input.locale,
          senderGender: input.senderGender,
          recipientGender: input.recipientGender,
          senderName: input.senderName,
          recipientName: input.recipientName,
          publicPreviewTitle: input.publicPreviewTitle,
          secretWordHash: input.secretWordHash,
          secretWordHint: input.secretWordHint,
          unlockAt: input.unlockAt ? new Date(input.unlockAt) : null,
          payload: input.payload,
          songRef: input.songRef,
          expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
          publishedAt: usedFreeSlot ? now : null,
        })
        .returning();
      return { gift: mapGiftRow(row), usedFreeSlot };
    });
  },

  async createGiftWithFreeQuotaStrict(
    input: Omit<
      GiftRecord,
      "id" | "viewCount" | "createdAt" | "updatedAt" | "status" | "tier" | "currency" | "publishedAt"
    >,
    maxFree: number
  ): Promise<GiftRecord | null> {
    if (maxFree <= 0) return null;
    const now = new Date();
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      const publishedOrPending = db.gifts.filter(
        (g) => g.userId === input.userId && (g.status === "active" || g.status === "pending_payment")
      ).length;
      let profile = db.profiles.find((p) => p.id === input.userId);
      if (!profile) {
        profile = {
          id: input.userId,
          email: "",
          role: "user",
          displayName: "مستخدم",
          freeGiftsUsed: 0,
          createdAt: now.toISOString(),
        };
        db.profiles.push(profile);
      }
      const currentUsed = Math.max(profile.freeGiftsUsed ?? 0, publishedOrPending);
      if (currentUsed >= maxFree) return null;
      profile.freeGiftsUsed = currentUsed + 1;
      const record: GiftRecord = {
        ...input,
        id: generateUuid(),
        status: "active",
        tier: "free",
        currency: null,
        publishedAt: now.toISOString(),
        viewCount: 0,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      };
      db.gifts.push(record);
      await writeLocalDb(db);
      return record;
    }

    const db = getPgDb();
    return db.transaction(async (tx) => {
      const claimedRows = await tx
        .update(schema.profiles)
        .set({ freeGiftsUsed: sql`${schema.profiles.freeGiftsUsed} + 1` })
        .where(and(eq(schema.profiles.id, input.userId), lt(schema.profiles.freeGiftsUsed, maxFree)))
        .returning({ freeGiftsUsed: schema.profiles.freeGiftsUsed });
      if (claimedRows.length === 0) return null;
      const [row] = await tx
        .insert(schema.gifts)
        .values({
          userId: input.userId,
          templateId: input.templateId,
          publicToken: input.publicToken,
          customSlug: input.customSlug,
          status: "active",
          tier: "free",
          currency: null,
          locale: input.locale,
          senderGender: input.senderGender,
          recipientGender: input.recipientGender,
          senderName: input.senderName,
          recipientName: input.recipientName,
          publicPreviewTitle: input.publicPreviewTitle,
          secretWordHash: input.secretWordHash,
          secretWordHint: input.secretWordHint,
          unlockAt: input.unlockAt ? new Date(input.unlockAt) : null,
          payload: input.payload,
          songRef: input.songRef,
          expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
          publishedAt: now,
        })
        .returning();
      return mapGiftRow(row);
    });
  },

  async createGiftWithPrepaidOrder(
    input: Omit<
      GiftRecord,
      "id" | "viewCount" | "createdAt" | "updatedAt" | "status" | "tier" | "currency" | "publishedAt"
    >
  ): Promise<{ gift: GiftRecord; orderId: string } | null> {
    const now = new Date();
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      const prepaidOrder = db.orders
        .filter((o) => o.userId === input.userId && o.status === "approved" && o.giftId === null)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
      if (!prepaidOrder) return null;

      const record: GiftRecord = {
        ...input,
        id: generateUuid(),
        status: "active",
        tier: "basic",
        currency: "EGP",
        publishedAt: now.toISOString(),
        viewCount: 0,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      };
      db.gifts.push(record);
      prepaidOrder.giftId = record.id;
      const receiptMedia = db.media.find((m) => m.id === prepaidOrder.receiptMediaId);
      if (receiptMedia && receiptMedia.giftId === null) {
        receiptMedia.giftId = record.id;
      }
      await writeLocalDb(db);
      return { gift: record, orderId: prepaidOrder.id };
    }

    const db = getPgDb();
    return db.transaction(async (tx) => {
      const [lockedOrder] = await tx
        .select({
          id: schema.orders.id,
          receiptMediaId: schema.orders.receiptMediaId,
        })
        .from(schema.orders)
        .where(
          and(
            eq(schema.orders.userId, input.userId),
            eq(schema.orders.status, "approved"),
            isNull(schema.orders.giftId)
          )
        )
        .orderBy(asc(schema.orders.createdAt))
        .limit(1)
        .for("update", { skipLocked: true });

      if (!lockedOrder) {
        return null;
      }

      const [row] = await tx
        .insert(schema.gifts)
        .values({
          userId: input.userId,
          templateId: input.templateId,
          publicToken: input.publicToken,
          customSlug: input.customSlug,
          status: "active",
          tier: "basic",
          currency: "EGP",
          locale: input.locale,
          senderGender: input.senderGender,
          recipientGender: input.recipientGender,
          senderName: input.senderName,
          recipientName: input.recipientName,
          publicPreviewTitle: input.publicPreviewTitle,
          secretWordHash: input.secretWordHash,
          secretWordHint: input.secretWordHint,
          unlockAt: input.unlockAt ? new Date(input.unlockAt) : null,
          payload: input.payload,
          songRef: input.songRef,
          expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
          publishedAt: now,
        })
        .returning();

      await tx
        .update(schema.orders)
        .set({ giftId: row.id })
        .where(eq(schema.orders.id, lockedOrder.id));

      await tx
        .update(schema.giftMedia)
        .set({ giftId: row.id })
        .where(and(eq(schema.giftMedia.id, lockedOrder.receiptMediaId), isNull(schema.giftMedia.giftId)));

      return { gift: mapGiftRow(row), orderId: lockedOrder.id };
    });
  },

  async getGiftById(id: string): Promise<GiftRecord | null> {
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      return db.gifts.find((g) => g.id === id) ?? null;
    }
    const db = getPgDb();
    const [row] = await db.select().from(schema.gifts).where(eq(schema.gifts.id, id)).limit(1);
    return row ? mapGiftRow(row) : null;
  },

  async getGiftByTokenOrSlug(tokenOrSlug: string): Promise<GiftRecord | null> {
    const clean = tokenOrSlug.trim();
    if (!clean) return null;
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      return (
        db.gifts.find(
          (g) => g.publicToken === clean || (g.customSlug && g.customSlug === clean.toLowerCase())
        ) ?? null
      );
    }
    const db = getPgDb();
    const [row] = await db
      .select()
      .from(schema.gifts)
      .where(or(eq(schema.gifts.publicToken, clean), eq(schema.gifts.customSlug, clean.toLowerCase())))
      .limit(1);
    return row ? mapGiftRow(row) : null;
  },

  async isSlugTaken(slug: string): Promise<boolean> {
    const normalized = slug.trim().toLowerCase();
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      return db.gifts.some((g) => g.customSlug === normalized && g.status !== "deleted");
    }
    const db = getPgDb();
    const [row] = await db
      .select({ id: schema.gifts.id })
      .from(schema.gifts)
      .where(and(eq(schema.gifts.customSlug, normalized), sql`${schema.gifts.status} != 'deleted'`))
      .limit(1);
    return Boolean(row);
  },

  async createGift(input: Omit<GiftRecord, "id" | "viewCount" | "createdAt" | "updatedAt">): Promise<GiftRecord> {
    const now = new Date();
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      const record: GiftRecord = {
        ...input,
        id: generateUuid(),
        viewCount: 0,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      };
      db.gifts.push(record);
      await writeLocalDb(db);
      return record;
    }
    const db = getPgDb();
    const [row] = await db
      .insert(schema.gifts)
      .values({
        userId: input.userId,
        templateId: input.templateId,
        publicToken: input.publicToken,
        customSlug: input.customSlug,
        status: input.status,
        tier: input.tier,
        currency: input.currency,
        locale: input.locale,
        senderGender: input.senderGender,
        recipientGender: input.recipientGender,
        senderName: input.senderName,
        recipientName: input.recipientName,
        publicPreviewTitle: input.publicPreviewTitle,
        secretWordHash: input.secretWordHash,
        secretWordHint: input.secretWordHint,
        unlockAt: input.unlockAt ? new Date(input.unlockAt) : null,
        payload: input.payload,
        songRef: input.songRef,
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
        publishedAt: input.publishedAt ? new Date(input.publishedAt) : null,
      })
      .returning();
    return mapGiftRow(row);
  },

  async updateGift(
    id: string,
    patch: Partial<
      Omit<GiftRecord, "id" | "userId" | "publicToken" | "createdAt" | "updatedAt">
    >
  ): Promise<GiftRecord | null> {
    const now = new Date();
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      const idx = db.gifts.findIndex((g) => g.id === id);
      if (idx === -1) return null;
      db.gifts[idx] = {
        ...db.gifts[idx],
        ...patch,
        updatedAt: now.toISOString(),
      };
      await writeLocalDb(db);
      return db.gifts[idx];
    }
    const db = getPgDb();
    const updateValues: Partial<typeof schema.gifts.$inferInsert> = {
      updatedAt: now,
    };
    if (patch.templateId !== undefined) updateValues.templateId = patch.templateId;
    if (patch.customSlug !== undefined) updateValues.customSlug = patch.customSlug;
    if (patch.status !== undefined) updateValues.status = patch.status;
    if (patch.tier !== undefined) updateValues.tier = patch.tier;
    if (patch.currency !== undefined) updateValues.currency = patch.currency;
    if (patch.senderGender !== undefined) updateValues.senderGender = patch.senderGender;
    if (patch.recipientGender !== undefined) updateValues.recipientGender = patch.recipientGender;
    if (patch.senderName !== undefined) updateValues.senderName = patch.senderName;
    if (patch.recipientName !== undefined) updateValues.recipientName = patch.recipientName;
    if (patch.publicPreviewTitle !== undefined) updateValues.publicPreviewTitle = patch.publicPreviewTitle;
    if (patch.secretWordHash !== undefined) updateValues.secretWordHash = patch.secretWordHash;
    if (patch.secretWordHint !== undefined) updateValues.secretWordHint = patch.secretWordHint;
    if (patch.unlockAt !== undefined) updateValues.unlockAt = patch.unlockAt ? new Date(patch.unlockAt) : null;
    if (patch.payload !== undefined) updateValues.payload = patch.payload;
    if (patch.songRef !== undefined) updateValues.songRef = patch.songRef;
    if (patch.publishedAt !== undefined) updateValues.publishedAt = patch.publishedAt ? new Date(patch.publishedAt) : null;

    const [row] = await db
      .update(schema.gifts)
      .set(updateValues)
      .where(eq(schema.gifts.id, id))
      .returning();
    return row ? mapGiftRow(row) : null;
  },

  async incrementGiftViews(id: string): Promise<void> {
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      const g = db.gifts.find((item) => item.id === id);
      if (g) {
        g.viewCount += 1;
        await writeLocalDb(db);
      }
      return;
    }
    const db = getPgDb();
    await db
      .update(schema.gifts)
      .set({ viewCount: sql`${schema.gifts.viewCount} + 1` })
      .where(eq(schema.gifts.id, id));
  },

  async recordUniqueGiftView(giftId: string, viewerHash: string): Promise<boolean> {
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      if (!db.giftViews) db.giftViews = [];
      const already = db.giftViews.some(
        (v) => v.giftId === giftId && v.viewerHash === viewerHash
      );
      if (already) return false;
      db.giftViews.push({
        giftId,
        viewerHash,
        firstViewedAt: new Date().toISOString(),
      });
      const g = db.gifts.find((item) => item.id === giftId);
      if (g) {
        g.viewCount += 1;
      }
      await writeLocalDb(db);
      return true;
    }

    const db = getPgDb();
    const inserted = await db
      .insert(schema.giftViews)
      .values({ giftId, viewerHash })
      .onConflictDoNothing({
        target: [schema.giftViews.giftId, schema.giftViews.viewerHash],
      })
      .returning({ id: schema.giftViews.id });

    if (inserted.length === 0) {
      return false;
    }

    await db
      .update(schema.gifts)
      .set({ viewCount: sql`${schema.gifts.viewCount} + 1` })
      .where(eq(schema.gifts.id, giftId));
    return true;
  },

  async deleteGiftHard(id: string): Promise<string[]> {
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      const targetGift = db.gifts.find((g) => g.id === id);
      if (targetGift && targetGift.tier === "free" && targetGift.status !== "draft") {
        let profile = db.profiles.find((p) => p.id === targetGift.userId);
        if (!profile) {
          profile = {
            id: targetGift.userId,
            email: "",
            role: "user",
            displayName: "مستخدم",
            freeGiftsUsed: 1,
            createdAt: new Date().toISOString(),
          };
          db.profiles.push(profile);
        } else {
          profile.freeGiftsUsed = Math.max(profile.freeGiftsUsed ?? 0, 1);
        }
      }
      const receiptMediaIds = new Set(
        db.orders.filter((o) => o.giftId === id).map((o) => o.receiptMediaId)
      );
      const storageKeys = Array.from(
        new Set(
          db.media
            .filter((m) => m.giftId === id || receiptMediaIds.has(m.id))
            .map((m) => m.storageKey)
        )
      );
      db.media = db.media.filter((m) => m.giftId !== id && !receiptMediaIds.has(m.id));
      db.attempts = db.attempts.filter((a) => a.giftId !== id);
      db.reports = db.reports.filter((r) => r.giftId !== id);
      db.orders = db.orders.filter((o) => o.giftId !== id);
      if (db.giftViews) {
        db.giftViews = db.giftViews.filter((v) => v.giftId !== id);
      }
      db.gifts = db.gifts.filter((g) => g.id !== id);
      await writeLocalDb(db);
      return storageKeys;
    }
    const db = getPgDb();
    return db.transaction(async (tx) => {
      const [targetGift] = await tx
        .select({ userId: schema.gifts.userId, tier: schema.gifts.tier, status: schema.gifts.status })
        .from(schema.gifts)
        .where(eq(schema.gifts.id, id))
        .limit(1);
      const orderRows = await tx
        .select({ receiptMediaId: schema.orders.receiptMediaId })
        .from(schema.orders)
        .where(eq(schema.orders.giftId, id));
      const receiptMediaIds = Array.from(new Set(orderRows.map((o) => o.receiptMediaId)));
      const mediaRows = await tx
        .select({ storageKey: schema.giftMedia.storageKey })
        .from(schema.giftMedia)
        .where(
          receiptMediaIds.length > 0
            ? or(eq(schema.giftMedia.giftId, id), inArray(schema.giftMedia.id, receiptMediaIds))
            : eq(schema.giftMedia.giftId, id)
        );
      if (targetGift && targetGift.tier === "free" && targetGift.status !== "draft") {
        await tx
          .update(schema.profiles)
          .set({ freeGiftsUsed: sql`greatest(${schema.profiles.freeGiftsUsed}, 1)` })
          .where(eq(schema.profiles.id, targetGift.userId));
      }
      // Delete orders before gifts/gift_media to satisfy orders.receipt_media_id ON DELETE RESTRICT
      await tx.delete(schema.orders).where(eq(schema.orders.giftId, id));
      if (receiptMediaIds.length > 0) {
        await tx.delete(schema.giftMedia).where(inArray(schema.giftMedia.id, receiptMediaIds));
      }
      await tx.delete(schema.gifts).where(eq(schema.gifts.id, id));
      return Array.from(new Set(mediaRows.map((m) => m.storageKey)));
    });
  },

  // Media operations
  async createMedia(input: Omit<GiftMediaRecord, "id" | "createdAt">): Promise<GiftMediaRecord> {
    const now = new Date();
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      const existing = db.media.find(
        (m) => m.storageKey === input.storageKey && m.ownerId === input.ownerId
      );
      if (existing) return existing;
      const rec: GiftMediaRecord = {
        ...input,
        id: generateUuid(),
        createdAt: now.toISOString(),
      };
      db.media.push(rec);
      await writeLocalDb(db);
      return rec;
    }
    const db = getPgDb();
    const inserted = await db
      .insert(schema.giftMedia)
      .values({
        giftId: input.giftId,
        ownerId: input.ownerId,
        kind: input.kind,
        storageKey: input.storageKey,
        mimeType: input.mimeType,
        byteSize: input.byteSize,
        durationSec: input.durationSec,
        caption: input.caption,
        revealChar: input.revealChar,
        sortOrder: input.sortOrder,
      })
      .onConflictDoNothing({ target: schema.giftMedia.storageKey })
      .returning();
    if (inserted[0]) {
      return mapMediaRow(inserted[0]);
    }
    const [existing] = await db
      .select()
      .from(schema.giftMedia)
      .where(
        and(
          eq(schema.giftMedia.storageKey, input.storageKey),
          eq(schema.giftMedia.ownerId, input.ownerId)
        )
      )
      .limit(1);
    if (!existing) {
      throw new Error("Media storage key conflict");
    }
    return mapMediaRow(existing);
  },

  async getMediaById(id: string): Promise<GiftMediaRecord | null> {
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      return db.media.find((m) => m.id === id) ?? null;
    }
    const db = getPgDb();
    const [row] = await db.select().from(schema.giftMedia).where(eq(schema.giftMedia.id, id)).limit(1);
    return row ? mapMediaRow(row) : null;
  },

  async listMediaByGiftId(giftId: string): Promise<GiftMediaRecord[]> {
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      return db.media.filter((m) => m.giftId === giftId).sort((a, b) => a.sortOrder - b.sortOrder);
    }
    const db = getPgDb();
    const rows = await db
      .select()
      .from(schema.giftMedia)
      .where(eq(schema.giftMedia.giftId, giftId))
      .orderBy(schema.giftMedia.sortOrder);
    return rows.map(mapMediaRow);
  },

  async countUploadsByUserSince(ownerId: string, sinceIso: string): Promise<number> {
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      return db.media.filter((m) => m.ownerId === ownerId && m.createdAt >= sinceIso).length;
    }
    const db = getPgDb();
    const [row] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.giftMedia)
      .where(and(eq(schema.giftMedia.ownerId, ownerId), gte(schema.giftMedia.createdAt, new Date(sinceIso))));
    return row?.count ?? 0;
  },

  async attachMediaToGift(ownerId: string, giftId: string, mediaIds: string[]): Promise<void> {
    if (mediaIds.length === 0) return;
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      db.media.forEach((m) => {
        if (m.ownerId === ownerId && mediaIds.includes(m.id) && (m.giftId === null || m.giftId === giftId)) {
          m.giftId = giftId;
        }
      });
      await writeLocalDb(db);
      return;
    }
    const db = getPgDb();
    await db
      .update(schema.giftMedia)
      .set({ giftId })
      .where(
        and(
          eq(schema.giftMedia.ownerId, ownerId),
          inArray(schema.giftMedia.id, mediaIds),
          or(isNull(schema.giftMedia.giftId), eq(schema.giftMedia.giftId, giftId))
        )
      );
  },

  async listOrphanMediaOlderThan(cutoffIso: string): Promise<GiftMediaRecord[]> {
    const cutoffMs = Date.parse(cutoffIso);
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      const referencedReceiptIds = new Set(db.orders.map((o) => o.receiptMediaId));
      return db.media.filter(
        (m) =>
          m.giftId === null &&
          !referencedReceiptIds.has(m.id) &&
          Date.parse(m.createdAt) < cutoffMs
      );
    }
    const db = getPgDb();
    const rows = await db
      .select()
      .from(schema.giftMedia)
      .where(
        and(
          isNull(schema.giftMedia.giftId),
          lt(schema.giftMedia.createdAt, new Date(cutoffIso)),
          sql`NOT EXISTS (SELECT 1 FROM ${schema.orders} o WHERE o.receipt_media_id = ${schema.giftMedia.id})`
        )
      );
    return rows.map(mapMediaRow);
  },

  async listAbandonedPendingGiftIdsOlderThan(cutoffIso: string): Promise<string[]> {
    const cutoffMs = Date.parse(cutoffIso);
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      const ordersByGift = new Map<string, OrderRecord[]>();
      for (const o of db.orders) {
        if (!o.giftId) continue;
        const list = ordersByGift.get(o.giftId) ?? [];
        list.push(o);
        ordersByGift.set(o.giftId, list);
      }
      return db.gifts
        .filter((g) => {
          if (g.status !== "pending_payment") return false;
          const giftOrders = ordersByGift.get(g.id) ?? [];
          if (giftOrders.length === 0) {
            return Date.parse(g.createdAt) < cutoffMs;
          }
          const hasPendingOrApproved = giftOrders.some(
            (o) => o.status === "pending_review" || o.status === "approved"
          );
          if (hasPendingOrApproved) return false;
          const hasRejected = giftOrders.some((o) => o.status === "rejected");
          if (!hasRejected) return false;
          const latestReviewMs = giftOrders.reduce((latest, o) => {
            const ts = Date.parse(o.reviewedAt || o.createdAt);
            return ts > latest ? ts : latest;
          }, -Infinity);
          return Number.isFinite(latestReviewMs) && latestReviewMs < cutoffMs;
        })
        .map((g) => g.id);
    }
    const db = getPgDb();
    const cutoffDate = new Date(cutoffIso);
    const rows = await db
      .select({ id: schema.gifts.id })
      .from(schema.gifts)
      .where(
        and(
          eq(schema.gifts.status, "pending_payment"),
          or(
            and(
              lt(schema.gifts.createdAt, cutoffDate),
              sql`NOT EXISTS (SELECT 1 FROM ${schema.orders} o WHERE o.gift_id = ${schema.gifts.id})`
            ),
            and(
              sql`EXISTS (SELECT 1 FROM ${schema.orders} o WHERE o.gift_id = ${schema.gifts.id} AND o.status = 'rejected')`,
              sql`NOT EXISTS (SELECT 1 FROM ${schema.orders} o WHERE o.gift_id = ${schema.gifts.id} AND o.status IN ('pending_review', 'approved'))`,
              sql`(SELECT MAX(COALESCE(o.reviewed_at, o.created_at)) FROM ${schema.orders} o WHERE o.gift_id = ${schema.gifts.id}) < ${cutoffIso}::timestamptz`
            )
          )
        )
      );
    return rows.map((r) => r.id);
  },

  async deleteGiftsHardByIds(ids: string[]): Promise<string[]> {
    if (ids.length === 0) return [];
    if (shouldUseLocalStore()) {
      const idSet = new Set(ids);
      const db = await readLocalDb();
      const receiptMediaIds = new Set(
        db.orders.filter((o) => o.giftId !== null && idSet.has(o.giftId)).map((o) => o.receiptMediaId)
      );
      const storageKeys = Array.from(
        new Set(
          db.media
            .filter((m) => (m.giftId && idSet.has(m.giftId)) || receiptMediaIds.has(m.id))
            .map((m) => m.storageKey)
        )
      );
      db.media = db.media.filter(
        (m) => (!m.giftId || !idSet.has(m.giftId)) && !receiptMediaIds.has(m.id)
      );
      db.attempts = db.attempts.filter((a) => !idSet.has(a.giftId));
      db.reports = db.reports.filter((r) => !idSet.has(r.giftId));
      db.orders = db.orders.filter((o) => !o.giftId || !idSet.has(o.giftId));
      if (db.giftViews) {
        db.giftViews = db.giftViews.filter((v) => !idSet.has(v.giftId));
      }
      db.gifts = db.gifts.filter((g) => !idSet.has(g.id));
      await writeLocalDb(db);
      return storageKeys;
    }
    const db = getPgDb();
    const CHUNK_SIZE = 100;
    const allStorageKeys = new Set<string>();
    for (let i = 0; i < ids.length; i += CHUNK_SIZE) {
      const chunkIds = ids.slice(i, i + CHUNK_SIZE);
      const chunkKeys = await db.transaction(async (tx) => {
        const orderRows = await tx
          .select({ receiptMediaId: schema.orders.receiptMediaId })
          .from(schema.orders)
          .where(inArray(schema.orders.giftId, chunkIds));
        const receiptMediaIds = Array.from(new Set(orderRows.map((o) => o.receiptMediaId)));
        const mediaRows = await tx
          .select({ storageKey: schema.giftMedia.storageKey })
          .from(schema.giftMedia)
          .where(
            receiptMediaIds.length > 0
              ? or(
                  inArray(schema.giftMedia.giftId, chunkIds),
                  inArray(schema.giftMedia.id, receiptMediaIds)
                )
              : inArray(schema.giftMedia.giftId, chunkIds)
          );
        // Delete orders before gifts/gift_media to satisfy orders.receipt_media_id ON DELETE RESTRICT
        await tx.delete(schema.orders).where(inArray(schema.orders.giftId, chunkIds));
        if (receiptMediaIds.length > 0) {
          await tx.delete(schema.giftMedia).where(inArray(schema.giftMedia.id, receiptMediaIds));
        }
        await tx.delete(schema.gifts).where(inArray(schema.gifts.id, chunkIds));
        return mediaRows.map((m) => m.storageKey);
      });
      for (const k of chunkKeys) allStorageKeys.add(k);
    }
    return Array.from(allStorageKeys);
  },

  async deleteMediaByIds(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      db.media = db.media.filter((m) => !ids.includes(m.id));
      await writeLocalDb(db);
      return;
    }
    const db = getPgDb();
    const CHUNK_SIZE = 100;
    for (let i = 0; i < ids.length; i += CHUNK_SIZE) {
      const chunkIds = ids.slice(i, i + CHUNK_SIZE);
      await db.delete(schema.giftMedia).where(inArray(schema.giftMedia.id, chunkIds));
    }
  },

  // Rate limiting attempts
  async countRecentPasswordAttempts(giftId: string, ipHash: string, sinceIso: string): Promise<number> {
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      return db.attempts.filter(
        (a) => a.giftId === giftId && a.ipHash === ipHash && a.attemptedAt >= sinceIso
      ).length;
    }
    const db = getPgDb();
    const [row] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.passwordAttempts)
      .where(
        and(
          eq(schema.passwordAttempts.giftId, giftId),
          eq(schema.passwordAttempts.ipHash, ipHash),
          gte(schema.passwordAttempts.attemptedAt, new Date(sinceIso))
        )
      );
    return row?.count ?? 0;
  },

  async recordPasswordAttempt(giftId: string, ipHash: string): Promise<void> {
    const now = new Date();
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      db.attempts.push({ giftId, ipHash, attemptedAt: now.toISOString() });
      await writeLocalDb(db);
      return;
    }
    const db = getPgDb();
    await db.insert(schema.passwordAttempts).values({ giftId, ipHash, attemptedAt: now });
  },

  async clearPasswordAttempts(giftId: string, ipHash: string): Promise<void> {
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      db.attempts = db.attempts.filter((a) => !(a.giftId === giftId && a.ipHash === ipHash));
      await writeLocalDb(db);
      return;
    }
    const db = getPgDb();
    await db
      .delete(schema.passwordAttempts)
      .where(and(eq(schema.passwordAttempts.giftId, giftId), eq(schema.passwordAttempts.ipHash, ipHash)));
  },

  // Reports
  async countRecentReportsByIp(ipHash: string, sinceIso: string): Promise<number> {
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      return db.reports.filter((r) => r.ipHash === ipHash && r.createdAt >= sinceIso).length;
    }
    const db = getPgDb();
    const [row] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.reports)
      .where(and(eq(schema.reports.ipHash, ipHash), gte(schema.reports.createdAt, new Date(sinceIso))));
    return row?.count ?? 0;
  },

  async createReport(input: { giftId: string; reason: string; note: string; ipHash: string }): Promise<ReportRecord> {
    const now = new Date();
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      const rec: ReportRecord = {
        id: generateUuid(),
        giftId: input.giftId,
        reason: input.reason,
        note: input.note || null,
        status: "open",
        ipHash: input.ipHash,
        createdAt: now.toISOString(),
      };
      db.reports.push(rec);
      await writeLocalDb(db);
      return rec;
    }
    const db = getPgDb();
    const [row] = await db
      .insert(schema.reports)
      .values({
        giftId: input.giftId,
        reason: input.reason,
        note: input.note || null,
        ipHash: input.ipHash,
      })
      .returning();
    return {
      id: row.id,
      giftId: row.giftId,
      reason: row.reason,
      note: row.note,
      status: row.status as ReportStatus,
      ipHash: row.ipHash,
      createdAt: row.createdAt.toISOString(),
    };
  },

  async createOrder(input: {
    userId: string;
    giftId: string | null;
    payerEmail?: string | null;
    amountEgp: number;
    provider: PaymentProviderType;
    senderRef: string | null;
    receiptMediaId: string;
  }): Promise<OrderRecord> {
    const now = new Date();
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      const rec: OrderRecord = {
        id: generateUuid(),
        userId: input.userId,
        giftId: input.giftId ?? null,
        payerEmail: input.payerEmail ?? null,
        amountEgp: input.amountEgp,
        provider: input.provider,
        senderRef: input.senderRef,
        receiptMediaId: input.receiptMediaId,
        status: "pending_review",
        adminNote: null,
        reviewedAt: null,
        createdAt: now.toISOString(),
      };
      db.orders.push(rec);
      await writeLocalDb(db);
      return rec;
    }
    const db = getPgDb();
    const [row] = await db
      .insert(schema.orders)
      .values({
        userId: input.userId,
        giftId: input.giftId ?? null,
        payerEmail: input.payerEmail ?? null,
        amountEgp: input.amountEgp,
        provider: input.provider,
        senderRef: input.senderRef,
        receiptMediaId: input.receiptMediaId,
        status: "pending_review",
      })
      .returning();
    return mapOrderRow(row);
  },

  async isReceiptMediaUsedInOrder(receiptMediaId: string): Promise<boolean> {
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      return db.orders.some((o) => o.receiptMediaId === receiptMediaId);
    }
    const db = getPgDb();
    const [row] = await db
      .select({ id: schema.orders.id })
      .from(schema.orders)
      .where(eq(schema.orders.receiptMediaId, receiptMediaId))
      .limit(1);
    return Boolean(row);
  },

  async getUserPrepaidOrderState(userId: string): Promise<UserPrepaidOrderState> {
    let prepaidOrders: OrderRecord[];
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      prepaidOrders = db.orders
        .filter((o) => o.userId === userId && o.giftId === null)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } else {
      const db = getPgDb();
      const rows = await db
        .select()
        .from(schema.orders)
        .where(and(eq(schema.orders.userId, userId), isNull(schema.orders.giftId)))
        .orderBy(desc(schema.orders.createdAt));
      prepaidOrders = rows.map(mapOrderRow);
    }

    const approvedCreditsCount = prepaidOrders.filter((o) => o.status === "approved").length;
    const pendingOrder = prepaidOrders.find((o) => o.status === "pending_review") ?? null;
    const latest = prepaidOrders[0] ?? null;
    const latestRejectedOrder =
      !pendingOrder && approvedCreditsCount === 0 && latest?.status === "rejected"
        ? latest
        : null;

    return {
      approvedCreditsCount,
      pendingOrder,
      latestRejectedOrder,
    };
  },

  async deleteOrderHard(orderId: string): Promise<string[]> {
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      const order = db.orders.find((o) => o.id === orderId);
      if (!order) return [];
      const receiptMedia = db.media.find((m) => m.id === order.receiptMediaId);
      db.orders = db.orders.filter((o) => o.id !== orderId);
      if (receiptMedia && !db.orders.some((o) => o.receiptMediaId === receiptMedia.id)) {
        db.media = db.media.filter((m) => m.id !== receiptMedia.id);
      }
      await writeLocalDb(db);
      return receiptMedia ? [receiptMedia.storageKey] : [];
    }

    const db = getPgDb();
    return db.transaction(async (tx) => {
      const [order] = await tx
        .select({ id: schema.orders.id, receiptMediaId: schema.orders.receiptMediaId })
        .from(schema.orders)
        .where(eq(schema.orders.id, orderId))
        .limit(1);
      if (!order) return [];

      const [media] = await tx
        .select({ id: schema.giftMedia.id, storageKey: schema.giftMedia.storageKey })
        .from(schema.giftMedia)
        .where(eq(schema.giftMedia.id, order.receiptMediaId))
        .limit(1);

      await tx.delete(schema.orders).where(eq(schema.orders.id, order.id));
      if (media) {
        await tx.delete(schema.giftMedia).where(eq(schema.giftMedia.id, media.id));
        return [media.storageKey];
      }
      return [];
    });
  },

  async listAbandonedRejectedPrepaidOrderIdsOlderThan(cutoffIso: string): Promise<string[]> {
    const cutoffMs = Date.parse(cutoffIso);
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      return db.orders
        .filter((o) => {
          if (o.giftId !== null || o.status !== "rejected") return false;
          const ts = Date.parse(o.reviewedAt || o.createdAt);
          return Number.isFinite(ts) && ts < cutoffMs;
        })
        .map((o) => o.id);
    }

    const db = getPgDb();
    const rows = await db
      .select({ id: schema.orders.id })
      .from(schema.orders)
      .where(
        and(
          isNull(schema.orders.giftId),
          eq(schema.orders.status, "rejected"),
          sql`COALESCE(${schema.orders.reviewedAt}, ${schema.orders.createdAt}) < ${cutoffIso}::timestamptz`
        )
      );
    return rows.map((r) => r.id);
  },

  async deleteOrdersHardByIds(ids: string[]): Promise<string[]> {
    if (ids.length === 0) return [];
    const allKeys = new Set<string>();
    for (const id of ids) {
      const keys = await this.deleteOrderHard(id);
      for (const k of keys) allKeys.add(k);
    }
    return Array.from(allKeys);
  },

  async getOrderById(orderId: string): Promise<OrderRecord | null> {
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      return db.orders.find((o) => o.id === orderId) ?? null;
    }
    const db = getPgDb();
    const [row] = await db
      .select()
      .from(schema.orders)
      .where(eq(schema.orders.id, orderId))
      .limit(1);
    return row ? mapOrderRow(row) : null;
  },

  async getLatestOrderByGiftId(giftId: string): Promise<OrderRecord | null> {
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      const list = db.orders
        .filter((o) => o.giftId === giftId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return list[0] ?? null;
    }
    const db = getPgDb();
    const [row] = await db
      .select()
      .from(schema.orders)
      .where(eq(schema.orders.giftId, giftId))
      .orderBy(desc(schema.orders.createdAt))
      .limit(1);
    return row ? mapOrderRow(row) : null;
  },

  async reviewOrder(orderId: string, decision: "approved" | "rejected", adminNote?: string): Promise<void> {
    const now = new Date();
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      const order = db.orders.find((o) => o.id === orderId);
      if (!order) return;
      order.status = decision;
      order.adminNote = adminNote || null;
      order.reviewedAt = now.toISOString();
      if (decision === "approved" && order.giftId) {
        const gift = db.gifts.find((g) => g.id === order.giftId);
        if (gift) {
          gift.status = "active";
          gift.publishedAt = gift.publishedAt || now.toISOString();
          gift.updatedAt = now.toISOString();
        }
      }
      await writeLocalDb(db);
      return;
    }
    const db = getPgDb();
    const [orderRow] = await db
      .update(schema.orders)
      .set({
        status: decision,
        adminNote: adminNote || null,
        reviewedAt: now,
      })
      .where(eq(schema.orders.id, orderId))
      .returning();
    if (orderRow && decision === "approved" && orderRow.giftId) {
      await db
        .update(schema.gifts)
        .set({
          status: "active",
          publishedAt: now,
          updatedAt: now,
        })
        .where(eq(schema.gifts.id, orderRow.giftId));
    }
  },

  async getAdminOverview(): Promise<{
    totalUsers: number;
    totalGifts: number;
    activeGifts: number;
    pendingPaymentGifts: number;
    suspendedGifts: number;
    totalViews: number;
    totalMediaBytes: number;
    pendingOrders: Array<
      OrderRecord & {
        isPrepaid: boolean;
        buyerDisplayName: string | null;
        giftToken: string;
        senderName: string;
        recipientName: string;
        receiptUrl: string;
      }
    >;
    openReports: Array<ReportRecord & { giftToken: string; senderName: string }>;
    gifts: Array<Pick<GiftRecord, "id" | "publicToken" | "templateId" | "status" | "senderName" | "recipientName" | "viewCount" | "createdAt">>;
  }> {
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      const nonDeleted = db.gifts.filter((g) => g.status !== "deleted");
      const pendingOrders = db.orders
        .filter((o) => o.status === "pending_review")
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((o) => {
          const g = o.giftId ? db.gifts.find((item) => item.id === o.giftId) : undefined;
          const p = db.profiles.find((item) => item.id === o.userId);
          return {
            ...o,
            payerEmail: o.payerEmail ?? p?.email ?? null,
            isPrepaid: o.giftId === null,
            buyerDisplayName: p?.displayName ?? null,
            giftToken: g?.publicToken || "",
            senderName: g?.senderName || "",
            recipientName: g?.recipientName || "",
            receiptUrl: `/api/media/${o.receiptMediaId}`,
          };
        });
      const openReports = db.reports
        .filter((r) => r.status === "open")
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((r) => {
          const g = db.gifts.find((item) => item.id === r.giftId);
          return {
            ...r,
            giftToken: g?.publicToken || "",
            senderName: g?.senderName || "",
          };
        });
      return {
        totalUsers: db.profiles.length,
        totalGifts: nonDeleted.length,
        activeGifts: nonDeleted.filter((g) => g.status === "active").length,
        pendingPaymentGifts: nonDeleted.filter((g) => g.status === "pending_payment").length,
        suspendedGifts: nonDeleted.filter((g) => g.status === "suspended").length,
        totalViews: nonDeleted.reduce((sum, g) => sum + g.viewCount, 0),
        totalMediaBytes: db.media.reduce((sum, m) => sum + m.byteSize, 0),
        pendingOrders,
        openReports,
        gifts: nonDeleted
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .map((g) => ({
            id: g.id,
            publicToken: g.publicToken,
            templateId: g.templateId,
            status: g.status,
            senderName: g.senderName,
            recipientName: g.recipientName,
            viewCount: g.viewCount,
            createdAt: g.createdAt,
          })),
      };
    }

    const db = getPgDb();
    const [userStats] = await db
      .select({ totalUsers: sql<number>`count(*)::int` })
      .from(schema.profiles);

    const [stats] = await db
      .select({
        totalGifts: sql<number>`count(*) filter (where status != 'deleted')::int`,
        activeGifts: sql<number>`count(*) filter (where status = 'active')::int`,
        pendingPaymentGifts: sql<number>`count(*) filter (where status = 'pending_payment')::int`,
        suspendedGifts: sql<number>`count(*) filter (where status = 'suspended')::int`,
        totalViews: sql<number>`coalesce(sum(view_count) filter (where status != 'deleted'), 0)::int`,
      })
      .from(schema.gifts);

    const [mediaStats] = await db
      .select({ totalBytes: sql<number>`coalesce(sum(byte_size), 0)::bigint` })
      .from(schema.giftMedia);

    const orderRows = await db
      .select({
        order: schema.orders,
        giftToken: schema.gifts.publicToken,
        senderName: schema.gifts.senderName,
        recipientName: schema.gifts.recipientName,
        buyerDisplayName: schema.profiles.displayName,
      })
      .from(schema.orders)
      .leftJoin(schema.gifts, eq(schema.orders.giftId, schema.gifts.id))
      .leftJoin(schema.profiles, eq(schema.orders.userId, schema.profiles.id))
      .where(eq(schema.orders.status, "pending_review"))
      .orderBy(desc(schema.orders.createdAt))
      .limit(50);

    const reportRows = await db
      .select({
        report: schema.reports,
        giftToken: schema.gifts.publicToken,
        senderName: schema.gifts.senderName,
      })
      .from(schema.reports)
      .innerJoin(schema.gifts, eq(schema.reports.giftId, schema.gifts.id))
      .where(eq(schema.reports.status, "open"))
      .orderBy(desc(schema.reports.createdAt))
      .limit(50);

    const giftRows = await db
      .select({
        id: schema.gifts.id,
        publicToken: schema.gifts.publicToken,
        templateId: schema.gifts.templateId,
        status: schema.gifts.status,
        senderName: schema.gifts.senderName,
        recipientName: schema.gifts.recipientName,
        viewCount: schema.gifts.viewCount,
        createdAt: schema.gifts.createdAt,
      })
      .from(schema.gifts)
      .where(sql`${schema.gifts.status} != 'deleted'`)
      .orderBy(desc(schema.gifts.createdAt));

    return {
      totalUsers: userStats?.totalUsers ?? 0,
      totalGifts: stats?.totalGifts ?? 0,
      activeGifts: stats?.activeGifts ?? 0,
      pendingPaymentGifts: stats?.pendingPaymentGifts ?? 0,
      suspendedGifts: stats?.suspendedGifts ?? 0,
      totalViews: stats?.totalViews ?? 0,
      totalMediaBytes: Number(mediaStats?.totalBytes ?? 0),
      pendingOrders: orderRows.map((o) => ({
        ...mapOrderRow(o.order),
        isPrepaid: o.order.giftId === null,
        buyerDisplayName: o.buyerDisplayName ?? null,
        giftToken: o.giftToken || "",
        senderName: o.senderName || "",
        recipientName: o.recipientName || "",
        receiptUrl: `/api/media/${o.order.receiptMediaId}`,
      })),
      openReports: reportRows.map((r) => ({
        id: r.report.id,
        giftId: r.report.giftId,
        reason: r.report.reason,
        note: r.report.note,
        status: r.report.status as ReportStatus,
        ipHash: r.report.ipHash,
        createdAt: r.report.createdAt.toISOString(),
        giftToken: r.giftToken,
        senderName: r.senderName,
      })),
      gifts: giftRows.map((g) => ({
        ...g,
        status: g.status as GiftStatus,
        createdAt: g.createdAt.toISOString(),
      })),
    };
  },

  async getSiteSettingsRaw(): Promise<unknown> {
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      return db.siteSettings ?? null;
    }
    const db = getPgDb();
    const [row] = await db
      .select({ config: schema.siteSettings.config })
      .from(schema.siteSettings)
      .where(eq(schema.siteSettings.id, "default"))
      .limit(1);
    return row?.config ?? null;
  },

  async saveSiteSettingsRaw(config: unknown, updatedBy: string): Promise<void> {
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      db.siteSettings = config;
      await writeLocalDb(db);
      return;
    }
    const db = getPgDb();
    const now = new Date();
    await db
      .insert(schema.siteSettings)
      .values({
        id: "default",
        config: config as Record<string, unknown>,
        updatedBy,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: schema.siteSettings.id,
        set: {
          config: config as Record<string, unknown>,
          updatedBy,
          updatedAt: now,
        },
      });

    // Also sync template metadata (isActive, nameAr, sortOrder) into public.templates for DB consistency
    const cfg = config as {
      templates?: {
        overrides?: Record<string, { isActive?: boolean; nameAr?: string; sortOrder?: number }>;
      };
    };
    const overrides = cfg?.templates?.overrides;
    if (overrides && typeof overrides === "object") {
      for (const [templateId, ov] of Object.entries(overrides)) {
        if (!ov || typeof ov !== "object") continue;
        await db
          .update(schema.templates)
          .set({
            ...(typeof ov.isActive === "boolean" ? { isActive: ov.isActive } : {}),
            ...(typeof ov.nameAr === "string" && ov.nameAr.trim() ? { nameAr: ov.nameAr.trim() } : {}),
            ...(typeof ov.sortOrder === "number" ? { sortOrder: ov.sortOrder } : {}),
          })
          .where(eq(schema.templates.id, templateId));
      }
    }
  },

  async updateReportStatus(reportId: string, status: ReportStatus): Promise<void> {
    if (shouldUseLocalStore()) {
      const db = await readLocalDb();
      const r = db.reports.find((item) => item.id === reportId);
      if (r) {
        r.status = status;
        await writeLocalDb(db);
      }
      return;
    }
    const db = getPgDb();
    await db.update(schema.reports).set({ status }).where(eq(schema.reports.id, reportId));
  },
};
