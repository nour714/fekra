import { APP_CONFIG } from "./config";
import type { PaymentProviderType } from "./db/types";

function escapeTelegramHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function buildOrderTelegramMessage(params: {
  orderId: string;
  senderName?: string | null;
  recipientName?: string | null;
  templateId?: string | null;
  amountEgp: number;
  provider: PaymentProviderType;
  senderRef?: string | null;
  userEmail?: string;
  isPrepaid?: boolean;
}): string {
  const providerLabel =
    params.provider === "instapay" ? "انستا باي (InstaPay)" : "فودافون كاش (Vodafone Cash)";
  const lines = [
    params.isPrepaid
      ? `💳 <b>طلب دفع مسبق جديد — ${escapeTelegramHtml(APP_CONFIG.brandNameAr)}</b>`
      : `💳 <b>طلب تحويل جديد — ${escapeTelegramHtml(APP_CONFIG.brandNameAr)}</b>`,
    ``,
  ];
  if (params.senderName && params.recipientName) {
    lines.push(
      `🎁 <b>الهدية:</b> ${escapeTelegramHtml(params.senderName)} ← ${escapeTelegramHtml(params.recipientName)}`
    );
  } else {
    lines.push(`🎁 <b>النوع:</b> دفع مسبق قبل التصميم (يُفتح الاستوديو بعد التأكيد)`);
  }
  if (params.templateId) {
    lines.push(`🎨 <b>القالب:</b> <code>${escapeTelegramHtml(params.templateId)}</code>`);
  }
  lines.push(`💰 <b>المبلغ:</b> ${params.amountEgp} ج.م`);
  lines.push(`🏦 <b>الوسيلة:</b> ${providerLabel}`);
  if (params.senderRef) {
    lines.push(`📱 <b>رقم/مرجع المحوّل:</b> <code>${escapeTelegramHtml(params.senderRef)}</code>`);
  }
  if (params.userEmail) {
    lines.push(`✉️ <b>حساب المستخدم:</b> ${escapeTelegramHtml(params.userEmail)}`);
  }
  lines.push(`🆔 <b>رقم الطلب:</b> <code>${escapeTelegramHtml(params.orderId.slice(0, 8))}</code>`);
  lines.push(``);
  lines.push(
    params.isPrepaid
      ? `افتح لوحة الإشراف لمراجعة صورة الإيصال وفتح استوديو التصميم للمستخدم:`
      : `افتح لوحة الإشراف لمراجعة صورة الإيصال وتفعيل الهدية:`
  );
  return lines.join("\n");
}

async function sendTelegramMessage(text: string, buttonLabel: string, buttonUrl: string): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID?.trim();
  if (!token || !chatId) {
    return false;
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(5000),
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: "HTML",
        disable_web_page_preview: true,
        reply_markup: {
          inline_keyboard: [[{ text: buttonLabel, url: buttonUrl }]],
        },
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function notifyAdminNewOrder(params: {
  orderId: string;
  senderName?: string | null;
  recipientName?: string | null;
  templateId?: string | null;
  amountEgp: number;
  provider: PaymentProviderType;
  senderRef?: string | null;
  userEmail?: string;
  isPrepaid?: boolean;
}): Promise<boolean> {
  const text = buildOrderTelegramMessage(params);
  return sendTelegramMessage(
    text,
    params.isPrepaid ? "مراجعة الإيصال وفتح التصميم ✅" : "مراجعة الإيصال وتفعيل الهدية ✅",
    `${APP_CONFIG.appUrl}/admin`
  );
}

export async function notifyAdminNewReport(params: {
  giftSenderName: string;
  reason: string;
  note?: string;
}): Promise<boolean> {
  const lines = [
    `🚩 <b>بلاغ جديد — ${escapeTelegramHtml(APP_CONFIG.brandNameAr)}</b>`,
    `🎁 <b>المرسل:</b> ${escapeTelegramHtml(params.giftSenderName)}`,
    `⚠️ <b>السبب:</b> <code>${escapeTelegramHtml(params.reason)}</code>`,
  ];
  if (params.note) {
    lines.push(`📝 <b>ملاحظة:</b> ${escapeTelegramHtml(params.note)}`);
  }
  return sendTelegramMessage(
    lines.join("\n"),
    "فتح لوحة الإشراف",
    `${APP_CONFIG.appUrl}/admin`
  );
}
