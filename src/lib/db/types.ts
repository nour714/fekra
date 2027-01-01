import type { RecipientGender, SenderGender } from "../copy-gender";
import type { GiftPayload } from "../validation";

export type GiftStatus = "draft" | "pending_payment" | "active" | "suspended" | "deleted";
export type MediaKind = "photo" | "voice_note" | "scratch_image" | "payment_receipt";
export type ReportStatus = "open" | "reviewed" | "resolved";
export type PaymentProviderType = "vodafone_cash" | "instapay";
export type OrderStatus = "pending_review" | "approved" | "rejected";

export interface GiftRecord {
  id: string;
  userId: string;
  templateId: string;
  publicToken: string;
  customSlug: string | null;
  status: GiftStatus;
  tier: "free" | "basic" | "vip";
  currency: string | null;
  locale: "ar" | "en";
  senderGender: SenderGender;
  recipientGender: RecipientGender;
  senderName: string;
  recipientName: string;
  publicPreviewTitle: string;
  secretWordHash: string | null;
  secretWordHint: string | null;
  unlockAt: string | null;
  payload: GiftPayload;
  songRef: string | null;
  viewCount: number;
  expiresAt: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface GiftMediaRecord {
  id: string;
  giftId: string | null;
  ownerId: string;
  kind: MediaKind;
  storageKey: string;
  mimeType: string;
  byteSize: number;
  durationSec: number | null;
  caption: string | null;
  revealChar: string | null;
  sortOrder: number;
  createdAt: string;
}

export interface ReportRecord {
  id: string;
  giftId: string;
  reason: string;
  note: string | null;
  status: ReportStatus;
  ipHash: string | null;
  createdAt: string;
}

export interface OrderRecord {
  id: string;
  userId: string;
  giftId: string | null;
  payerEmail: string | null;
  amountEgp: number;
  provider: PaymentProviderType;
  senderRef: string | null;
  receiptMediaId: string;
  status: OrderStatus;
  adminNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface UserPrepaidOrderState {
  approvedCreditsCount: number;
  pendingOrder: OrderRecord | null;
  latestRejectedOrder: OrderRecord | null;
}

export interface PasswordAttemptRecord {
  giftId: string;
  ipHash: string;
  attemptedAt: string;
}

export interface ResolvedPhoto {
  id: string;
  url: string;
  caption: string;
  revealChar: string;
}

export interface RecipientGiftView {
  id: string;
  publicToken: string;
  templateId: string;
  senderGender: SenderGender;
  recipientGender: RecipientGender;
  senderName: string;
  recipientName: string;
  songRef: string | null;
  songUrl: string | null;
  songTitle: string | null;
  voiceNoteUrl: string | null;
  scratchImageUrl: string | null;
  photos: ResolvedPhoto[];
  payload: GiftPayload;
  isDemo?: boolean;
}
