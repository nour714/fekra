import { describe, expect, it } from "vitest";
import { getViewedCookieName, hashGiftViewer } from "@/lib/security";

describe("unique gift viewer hashing & cookie naming", () => {
  it("produces deterministic viewer hashes per gift and viewer identity", () => {
    const h1 = hashGiftViewer("gift-1", {
      ip: "156.200.10.5",
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)",
    });
    const h2 = hashGiftViewer("gift-1", {
      ip: "156.200.10.5",
      userAgent: "  mozilla/5.0 (iphone; cpu iphone os 18_0 like mac os x)  ",
    });
    const otherDeviceSameIp = hashGiftViewer("gift-1", {
      ip: "156.200.10.5",
      userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8)",
    });
    const otherGift = hashGiftViewer("gift-2", {
      ip: "156.200.10.5",
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)",
    });

    expect(h1).toBe(h2);
    expect(h1).not.toBe(otherDeviceSameIp);
    expect(h1).not.toBe(otherGift);
    expect(h1).toHaveLength(32);
  });

  it("prefers stable userId when viewer is signed in", () => {
    const a = hashGiftViewer("gift-1", { userId: "user-abc", ip: "1.1.1.1", userAgent: "UA-1" });
    const b = hashGiftViewer("gift-1", { userId: "user-abc", ip: "2.2.2.2", userAgent: "UA-2" });
    const c = hashGiftViewer("gift-1", { userId: "user-xyz", ip: "1.1.1.1", userAgent: "UA-1" });

    expect(a).toBe(b);
    expect(a).not.toBe(c);
  });

  it("sanitizes giftId in viewed cookie name", () => {
    expect(getViewedCookieName("123e4567-e89b")).toBe("fekra_viewed_123e4567-e89b");
    expect(getViewedCookieName("../bad;name")).toBe("fekra_viewed_badname");
  });
});
