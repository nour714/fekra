import { describe, expect, it } from "vitest";
import { APP_CONFIG, isFreePromoActive, isGiftFreeForUser } from "@/lib/config";
import { createOrderSchema } from "@/lib/validation";

describe("pricing & 14-day launch promo", () => {
  it("sets base template price to 50 EGP", () => {
    expect(APP_CONFIG.pricing.templatePriceEgp).toBe(50);
  });

  it("treats 1st gift as free while promo is active, and 2nd gift as paid", () => {
    const insidePromo = new Date("2026-12-30T12:00:00Z");
    expect(isFreePromoActive(insidePromo)).toBe(true);
    expect(isGiftFreeForUser(0, insidePromo)).toBe(true);
    expect(isGiftFreeForUser(1, insidePromo)).toBe(false);
  });

  it("requires payment for all gifts after the 14-day promo ends", () => {
    const afterPromo = new Date("2027-02-01T00:00:00Z");
    expect(isFreePromoActive(afterPromo)).toBe(false);
    expect(isGiftFreeForUser(0, afterPromo)).toBe(false);
  });

  it("enforces mandatory receipt upload on Vodafone Cash / InstaPay order", () => {
    const missingReceipt = createOrderSchema.safeParse({
      giftId: "11111111-1111-4111-8111-111111111111",
      provider: "instapay",
      receiptMediaId: "",
    });
    expect(missingReceipt.success).toBe(false);

    const validOrder = createOrderSchema.safeParse({
      giftId: "11111111-1111-4111-8111-111111111111",
      provider: "vodafone_cash",
      receiptMediaId: "22222222-2222-4222-8222-222222222222",
      senderRef: "01012345678",
    });
    expect(validOrder.success).toBe(true);
  });
});
