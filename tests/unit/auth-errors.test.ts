import { describe, expect, it } from "vitest";
import { extractSupabaseAccessToken, hasSupabaseAuthTokenCookie } from "@/lib/auth";
import {
  mapSupabaseAuthError,
  sanitizeNextPath,
  validatePasswordStrength,
} from "@/lib/auth-errors";

describe("auth-errors helpers", () => {
  it("sanitizes next paths and blocks open redirects", () => {
    expect(sanitizeNextPath("/dashboard")).toBe("/dashboard");
    expect(sanitizeNextPath("/create?template=crimson-seal")).toBe("/create?template=crimson-seal");
    expect(sanitizeNextPath("//evil.example")).toBe("/dashboard");
    expect(sanitizeNextPath("https://evil.example")).toBe("/dashboard");
    expect(sanitizeNextPath("/\\evil")).toBe("/dashboard");
    expect(sanitizeNextPath(null)).toBe("/dashboard");
  });

  it("validates password minimum length", () => {
    expect(validatePasswordStrength("1234567")).not.toBeNull();
    expect(validatePasswordStrength("12345678")).toBeNull();
    expect(validatePasswordStrength("StrongPass!2026")).toBeNull();
  });

  it("maps Supabase rate-limit, invalid credentials, duplicate, and expired link errors to clear Arabic", () => {
    expect(
      mapSupabaseAuthError({ code: "over_email_send_rate_limit", status: 429, message: "email rate limit exceeded" })
    ).toContain("الحد المؤقت");

    expect(
      mapSupabaseAuthError({ code: "invalid_credentials", message: "Invalid login credentials" })
    ).toContain("كلمة السر غير صحيحة");

    expect(
      mapSupabaseAuthError({ code: "user_already_exists", message: "User already registered" })
    ).toContain("مسجّل بالفعل");

    expect(mapSupabaseAuthError("otp_expired")).toContain("منتهي الصلاحية");
    expect(mapSupabaseAuthError({ code: "email_not_confirmed" })).toContain("التفعيل");
    expect(mapSupabaseAuthError({ code: "same_password" })).toContain("مختلفة");
  });

  it("ignores sb-*-auth-token-code-verifier and reads chunked auth-token.0/.1 cookies correctly", () => {
    const payload = JSON.stringify({ access_token: "hdr.payload.sig", expires_at: 9999999999 });
    const encoded = "base64-" + Buffer.from(payload, "utf-8").toString("base64url");
    const mid = Math.floor(encoded.length / 2);

    // Code verifier alone MUST NOT look like an active session cookie
    expect(
      hasSupabaseAuthTokenCookie([
        { name: "sb-flznttnusdinziwarlnw-auth-token-code-verifier", value: "random-pkce-string" },
      ])
    ).toBe(false);

    // When code-verifier coexists with chunked .0/.1 cookies, token extraction MUST ignore verifier
    const cookiesWithVerifier = [
      { name: "sb-flznttnusdinziwarlnw-auth-token-code-verifier", value: "random-pkce-string" },
      { name: "sb-flznttnusdinziwarlnw-auth-token.0", value: encoded.slice(0, mid) },
      { name: "sb-flznttnusdinziwarlnw-auth-token.1", value: encoded.slice(mid) },
    ];
    expect(hasSupabaseAuthTokenCookie(cookiesWithVerifier)).toBe(true);
    expect(extractSupabaseAccessToken(cookiesWithVerifier)).toBe("hdr.payload.sig");
  });
});
