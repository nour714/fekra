import { afterEach, describe, expect, it, vi } from "vitest";
import { buildOrderTelegramMessage, notifyAdminNewOrder } from "@/lib/notifications";

describe("Telegram admin notifications", () => {
  const originalToken = process.env.TELEGRAM_BOT_TOKEN;
  const originalChat = process.env.TELEGRAM_ADMIN_CHAT_ID;

  afterEach(() => {
    process.env.TELEGRAM_BOT_TOKEN = originalToken;
    process.env.TELEGRAM_ADMIN_CHAT_ID = originalChat;
    vi.unstubAllGlobals();
  });

  it("escapes HTML special characters in user input", () => {
    const msg = buildOrderTelegramMessage({
      orderId: "12345678-abcd-4000-a000-000000000000",
      senderName: "<script>عمر</script>",
      recipientName: "مريم & سارة",
      templateId: "crimson-seal",
      amountEgp: 50,
      provider: "instapay",
      senderRef: "010<123>",
    });
    expect(msg).not.toContain("<script>");
    expect(msg).toContain("&lt;script&gt;عمر&lt;/script&gt;");
    expect(msg).toContain("مريم &amp; سارة");
    expect(msg).toContain("50 ج.م");
    expect(msg).toContain("انستا باي");
  });

  it("returns false cleanly when env vars are unset", async () => {
    delete process.env.TELEGRAM_BOT_TOKEN;
    delete process.env.TELEGRAM_ADMIN_CHAT_ID;
    const sent = await notifyAdminNewOrder({
      orderId: "12345678-abcd-4000-a000-000000000000",
      senderName: "عمر",
      recipientName: "مريم",
      templateId: "crimson-seal",
      amountEgp: 50,
      provider: "vodafone_cash",
    });
    expect(sent).toBe(false);
  });

  it("sends Telegram Bot API request with admin inline button when configured", async () => {
    process.env.TELEGRAM_BOT_TOKEN = "123456:TEST_TOKEN";
    process.env.TELEGRAM_ADMIN_CHAT_ID = "987654321";

    const mockFetch = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", mockFetch);

    const sent = await notifyAdminNewOrder({
      orderId: "12345678-abcd-4000-a000-000000000000",
      senderName: "عمر",
      recipientName: "مريم",
      templateId: "crimson-seal",
      amountEgp: 50,
      provider: "vodafone_cash",
      senderRef: "01012345678",
    });

    expect(sent).toBe(true);
    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [url, init] = mockFetch.mock.calls[0];
    expect(url).toBe("https://api.telegram.org/bot123456:TEST_TOKEN/sendMessage");
    const parsedBody = JSON.parse(init.body);
    expect(parsedBody.chat_id).toBe("987654321");
    expect(parsedBody.parse_mode).toBe("HTML");
    expect(parsedBody.reply_markup.inline_keyboard[0][0].url).toContain("/admin");
  });
});
