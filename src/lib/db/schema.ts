import { pgTable, uuid, text, boolean, integer, timestamp, jsonb, bigserial } from "drizzle-orm/pg-core";

export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey(),
  role: text("role").notNull().default("user"),
  displayName: text("display_name"),
  freeGiftsUsed: integer("free_gifts_used").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const templates = pgTable("templates", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  category: text("category").notNull(),
  nameAr: text("name_ar").notNull(),
  themeTokens: jsonb("theme_tokens").notNull(),
  defaultSections: jsonb("default_sections").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const gifts = pgTable("gifts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  templateId: text("template_id").notNull(),
  publicToken: text("public_token").notNull().unique(),
  customSlug: text("custom_slug").unique(),
  status: text("status").notNull().default("draft"),
  tier: text("tier").notNull().default("free"),
  currency: text("currency"),
  locale: text("locale").notNull().default("ar"),
  senderGender: text("sender_gender").notNull().default("male"),
  recipientGender: text("recipient_gender").notNull().default("female"),
  senderName: text("sender_name").notNull(),
  recipientName: text("recipient_name").notNull(),
  publicPreviewTitle: text("public_preview_title").notNull().default("وصلتك هدية خاصة 💌"),
  secretWordHash: text("secret_word_hash"),
  secretWordHint: text("secret_word_hint"),
  unlockAt: timestamp("unlock_at", { withTimezone: true }),
  payload: jsonb("payload").notNull(),
  songRef: text("song_ref"),
  viewCount: integer("view_count").notNull().default(0),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const giftMedia = pgTable("gift_media", {
  id: uuid("id").primaryKey().defaultRandom(),
  giftId: uuid("gift_id"),
  ownerId: uuid("owner_id").notNull(),
  kind: text("kind").notNull(),
  storageKey: text("storage_key").notNull().unique(),
  mimeType: text("mime_type").notNull(),
  byteSize: integer("byte_size").notNull(),
  durationSec: integer("duration_sec"),
  caption: text("caption"),
  revealChar: text("reveal_char"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const passwordAttempts = pgTable("password_attempts", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  giftId: uuid("gift_id").notNull(),
  ipHash: text("ip_hash").notNull(),
  attemptedAt: timestamp("attempted_at", { withTimezone: true }).notNull().defaultNow(),
});

export const reports = pgTable("reports", {
  id: uuid("id").primaryKey().defaultRandom(),
  giftId: uuid("gift_id").notNull(),
  reason: text("reason").notNull(),
  note: text("note"),
  status: text("status").notNull().default("open"),
  ipHash: text("ip_hash"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const orders = pgTable("orders", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  giftId: uuid("gift_id"),
  payerEmail: text("payer_email"),
  amountEgp: integer("amount_egp").notNull().default(50),
  provider: text("provider").notNull(),
  senderRef: text("sender_ref"),
  receiptMediaId: uuid("receipt_media_id").notNull(),
  status: text("status").notNull().default("pending_review"),
  adminNote: text("admin_note"),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const siteSettings = pgTable("site_settings", {
  id: text("id").primaryKey().default("default"),
  config: jsonb("config").notNull().default({}),
  updatedBy: uuid("updated_by"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const giftViews = pgTable("gift_views", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  giftId: uuid("gift_id").notNull(),
  viewerHash: text("viewer_hash").notNull(),
  firstViewedAt: timestamp("first_viewed_at", { withTimezone: true }).notNull().defaultNow(),
});
