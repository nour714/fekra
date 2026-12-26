export interface AuthErrorLike {
  message?: string | null;
  code?: string | null;
  status?: number | null;
}

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;

export function sanitizeNextPath(nextPath: string | null | undefined, fallback = "/dashboard"): string {
  if (!nextPath) return fallback;
  const trimmed = nextPath.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return fallback;
  }
  return trimmed;
}

export function validatePasswordStrength(password: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `كلمة السر يجب أن تكون ${MIN_PASSWORD_LENGTH} أحرف على الأقل.`;
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return "كلمة السر طويلة جداً.";
  }
  return null;
}

export function mapSupabaseAuthError(err: AuthErrorLike | string | null | undefined): string {
  if (!err) {
    return "تعذّر إتمام العملية. جرّب مرة أخرى.";
  }

  const rawCode = typeof err === "string" ? err : (err.code ?? "");
  const rawMsg = typeof err === "string" ? err : (err.message ?? "");
  const status = typeof err === "string" ? null : (err.status ?? null);

  const code = rawCode.toLowerCase();
  const msg = rawMsg.toLowerCase();

  if (
    status === 429 ||
    code.includes("over_email_send_rate_limit") ||
    code.includes("over_request_rate_limit") ||
    msg.includes("rate limit") ||
    msg.includes("only request this after")
  ) {
    return "تم تجاوز الحد المؤقت لإرسال الإيميلات. سجّل الدخول بكلمة السر أو انتظر قليلاً ثم جرّب مرة أخرى.";
  }

  if (
    code.includes("invalid_credentials") ||
    msg.includes("invalid login credentials") ||
    msg.includes("invalid email or password")
  ) {
    return "البريد الإلكتروني أو كلمة السر غير صحيحة. لو كنت أنشأت حسابك سابقاً بالرابط السحري بدون كلمة سر، استخدم «رابط الإيميل» أو «نسيت كلمة السر» لتعيين كلمة سر.";
  }

  if (code.includes("email_not_confirmed") || msg.includes("email not confirmed")) {
    return "حسابك بانتظار التفعيل — افتح رسالة التأكيد في بريدك الإلكتروني أولاً.";
  }

  if (
    code.includes("user_already_exists") ||
    code.includes("email_exists") ||
    msg.includes("user already registered") ||
    msg.includes("already been registered")
  ) {
    return "هذا البريد الإلكتروني مسجّل بالفعل. انتقل إلى «تسجيل الدخول» أو استخدم «نسيت كلمة السر».";
  }

  if (
    code.includes("weak_password") ||
    msg.includes("password should be at least") ||
    msg.includes("password is too short")
  ) {
    return `كلمة السر ضعيفة — استخدم ${MIN_PASSWORD_LENGTH} أحرف على الأقل.`;
  }

  if (code.includes("same_password") || msg.includes("different from the old password")) {
    return "اختر كلمة سر جديدة مختلفة عن كلمة السر الحالية.";
  }

  if (
    code.includes("otp_expired") ||
    code.includes("access_denied") ||
    code.includes("callback_failed") ||
    msg.includes("one-time token not found") ||
    msg.includes("invalid or has expired") ||
    msg.includes("expired")
  ) {
    return "رابط الدخول منتهي الصلاحية أو استُخدم من قبل. تأكد من فتح أحدث رسالة في بريدك، أو سجّل الدخول بكلمة السر.";
  }

  if (code.includes("signup_disabled") || msg.includes("signups not allowed")) {
    return "إنشاء الحسابات الجديدة غير مفعّل حالياً.";
  }

  return "تعذّر إتمام العملية. تأكد من البريد الإلكتروني والبيانات ثم جرّب مرة أخرى.";
}
