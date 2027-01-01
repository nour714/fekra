import { z } from "zod";
import { APP_CONFIG } from "./config";
import { TEMPLATES } from "./templates";

const validTemplateIds = TEMPLATES.map((t) => t.id) as [string, ...string[]];

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "الرابط المخصص يجب أن يكون 3 أحرف على الأقل")
  .max(40, "الرابط المخصص لا يتجاوز 40 حرفاً")
  .regex(/^[a-z0-9][a-z0-9-]*[a-z0-9]$/, "استخدم حروفاً إنجليزية صغيرة وأرقام وشرطة (-) فقط")
  .refine(
    (val) => !(APP_CONFIG.reservedSlugs as readonly string[]).includes(val),
    "هذا الاسم محجوز، جرّب اسماً آخر"
  );

export const giftPayloadSchema = z.object({
  letterTitle: z.string().trim().max(120).default("رسالة من القلب"),
  letterBody: z.string().trim().min(1, "اكتب رسالتك الرئيسية").max(4000),
  counterEnabled: z.boolean().default(true),
  counterLabel: z.string().trim().max(120).default(""),
  counterDate: z.string().trim().max(64).optional().nullable(),
  revealWord: z.string().trim().max(APP_CONFIG.quotas.maxRevealWordChars).default(""),
  scratchEnabled: z.boolean().default(true),
  scratchTitle: z.string().trim().max(80).default(""),
  scratchText: z.string().trim().max(400).default(""),
  scratchImageMediaId: z.string().uuid().optional().nullable(),
  finalEnabled: z.boolean().default(true),
  finalTitle: z.string().trim().max(120).default("رسالة أخيرة"),
  finalMessage: z.string().trim().max(1000).default(""),
  reasons: z.array(z.string().trim().min(1).max(200)).max(APP_CONFIG.quotas.maxReasons).default([]),
  externalSongUrl: z.string().trim().max(300).optional().nullable(),
  showViralFooter: z.boolean().default(true),
  voiceNoteMediaId: z.string().uuid().optional().nullable(),
  photos: z
    .array(
      z.object({
        mediaId: z.string().uuid(),
        caption: z.string().trim().max(180).optional().default(""),
        revealChar: z.string().trim().max(4).optional().default(""),
      })
    )
    .max(APP_CONFIG.quotas.maxPhotosPerGift)
    .default([]),
});

export type GiftPayload = z.infer<typeof giftPayloadSchema>;

export const createGiftSchema = z
  .object({
    templateId: z.enum(validTemplateIds),
    senderGender: z.enum(["male", "female", "neutral"]).default("male"),
    recipientGender: z.enum(["male", "female", "neutral", "plural"]).default("female"),
    senderName: z.string().trim().min(1, "اكتب اسم المرسل").max(60),
    recipientName: z.string().trim().min(1, "اكتب اسم المستلم").max(60),
    publicPreviewTitle: z.string().trim().max(100).optional(),
    customSlug: slugSchema.optional().or(z.literal("")).nullable(),
    secretWord: z.string().trim().max(60).optional().nullable(),
    secretWordHint: z.string().trim().max(140).optional().nullable(),
    unlockAt: z.string().trim().max(64).optional().nullable(),
    songRef: z.string().trim().max(100).optional().nullable(),
    status: z.enum(["draft", "active"]).default("active"),
    turnstileToken: z.string().optional().nullable(),
    payload: giftPayloadSchema,
  })
  .superRefine((data, ctx) => {
    const cleanSlug = data.customSlug?.trim();
    const cleanSecret = data.secretWord?.trim();
    if (cleanSlug && !cleanSecret) {
      ctx.addIssue({
        code: "custom",
        path: ["secretWord"],
        message: "كلمة السر إلزامية عند استخدام رابط مخصص لحماية خصوصية هديتك",
      });
    }
    if (data.unlockAt) {
      const dt = new Date(data.unlockAt);
      if (Number.isNaN(dt.getTime())) {
        ctx.addIssue({
          code: "custom",
          path: ["unlockAt"],
          message: "تاريخ فتح الكبسولة الزمنية غير صالح",
        });
      }
    }
  });

export const updateGiftSchema = z.object({
  templateId: z.enum(validTemplateIds).optional(),
  senderGender: z.enum(["male", "female", "neutral"]).optional(),
  recipientGender: z.enum(["male", "female", "neutral", "plural"]).optional(),
  senderName: z.string().trim().min(1).max(60).optional(),
  recipientName: z.string().trim().min(1).max(60).optional(),
  publicPreviewTitle: z.string().trim().max(100).optional(),
  secretWord: z.string().trim().max(60).optional().nullable(),
  clearSecretWord: z.boolean().optional(),
  secretWordHint: z.string().trim().max(140).optional().nullable(),
  unlockAt: z.string().trim().max(64).optional().nullable(),
  songRef: z.string().trim().max(100).optional().nullable(),
  status: z.enum(["draft", "active"]).optional(),
  payload: giftPayloadSchema.optional(),
});

export function hasGiftNameMutation(
  existing: { senderName: string; recipientName: string },
  incoming: { senderName?: string; recipientName?: string }
): boolean {
  if (incoming.senderName !== undefined && incoming.senderName.trim() !== existing.senderName.trim()) {
    return true;
  }
  if (incoming.recipientName !== undefined && incoming.recipientName.trim() !== existing.recipientName.trim()) {
    return true;
  }
  return false;
}

export const unlockSchema = z.object({
  secretWord: z.string().trim().min(1, "اكتب كلمة السر").max(60),
});

export const reportSchema = z.object({
  giftToken: z.string().trim().min(1).max(60),
  reason: z.enum(["harassment", "inappropriate", "privacy", "spam", "other"]),
  note: z.string().trim().max(500).optional().default(""),
  turnstileToken: z.string().optional().nullable(),
});

export const createOrderSchema = z.object({
  giftId: z.string().uuid("معرّف الهدية غير صالح").optional().nullable(),
  provider: z.enum(["vodafone_cash", "instapay"]),
  receiptMediaId: z.string().uuid("يرجى رفع صورة إيصال التحويل أولاً"),
  senderRef: z.string().trim().max(80).optional().default(""),
});

export function verifyMagicBytes(bytes: Uint8Array, mime: string): boolean {
  if (bytes.length < 12) return false;
  const startsWith = (sig: number[], offset = 0) =>
    sig.every((val, i) => bytes[offset + i] === val);

  const normalizedMime = mime.toLowerCase().split(";")[0]?.trim() || "";

  if (normalizedMime === "image/jpeg") {
    return startsWith([0xff, 0xd8, 0xff]);
  }
  if (normalizedMime === "image/png") {
    return startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  }
  if (normalizedMime === "image/webp") {
    return startsWith([0x52, 0x49, 0x46, 0x46], 0) && startsWith([0x57, 0x45, 0x42, 0x50], 8);
  }
  if (normalizedMime === "audio/webm") {
    return startsWith([0x1a, 0x45, 0xdf, 0xa3]);
  }
  if (normalizedMime === "audio/mp4" || normalizedMime === "audio/x-m4a") {
    // ISO Base Media File Format: bytes 4..7 == "ftyp"
    return startsWith([0x66, 0x74, 0x79, 0x70], 4);
  }
  if (normalizedMime === "audio/mpeg") {
    // ID3 tag or MPEG frame sync
    const isId3 = startsWith([0x49, 0x44, 0x33]);
    const isSync = bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0;
    return isId3 || isSync;
  }
  if (normalizedMime === "audio/aac") {
    return bytes[0] === 0xff && (bytes[1] === 0xf1 || bytes[1] === 0xf9 || (bytes[1] & 0xf0) === 0xf0);
  }
  if (
    normalizedMime === "audio/wav" ||
    normalizedMime === "audio/x-wav" ||
    normalizedMime === "audio/wave"
  ) {
    // RIFF....WAVE
    return startsWith([0x52, 0x49, 0x46, 0x46], 0) && startsWith([0x57, 0x41, 0x56, 0x45], 8);
  }
  if (normalizedMime === "audio/ogg") {
    // OggS
    return startsWith([0x4f, 0x67, 0x67, 0x53], 0);
  }

  return false;
}
