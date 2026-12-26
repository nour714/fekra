import { describe, expect, it } from "vitest";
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
});
