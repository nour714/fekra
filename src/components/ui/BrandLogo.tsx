import { useId } from "react";
import { APP_CONFIG } from "@/lib/config";

interface BrandMarkProps {
  className?: string;
  size?: number;
}

/**
 * Custom vector emblem for Fekra:
 * An organic scalloped ruby wax seal with an antique brass inner ring,
 * cradling a minimal folded envelope and a glowing golden spark.
 */
export function BrandMark({ className = "", size = 40 }: BrandMarkProps) {
  const uid = useId().replace(/:/g, "");
  const waxId = `fekraWax-${uid}`;
  const goldId = `fekraGold-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={waxId} cx="32%" cy="24%" r="78%">
          <stop offset="0%" stopColor="#B0284F" />
          <stop offset="55%" stopColor="#8E1F3F" />
          <stop offset="100%" stopColor="#560E23" />
        </radialGradient>
        <linearGradient id={goldId} x1="12" y1="8" x2="54" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F5DC9F" />
          <stop offset="50%" stopColor="#D4A657" />
          <stop offset="100%" stopColor="#9E6E24" />
        </linearGradient>
      </defs>

      {/* Organic wax-seal silhouette */}
      <path
        d="M32 3.2C35.8 3.2 38.4 5.5 41.8 6.4C45.3 7.3 48.9 6.6 51.6 9.3C54.3 12 53.6 15.6 54.5 19.1C55.4 22.5 57.8 25.1 57.8 29C57.8 32.8 55.6 35.6 54.8 39.1C54 42.6 54.7 46.2 52.1 48.9C49.4 51.6 45.8 50.9 42.3 51.8C38.8 52.7 36.2 55.2 32.3 55.2C28.5 55.2 25.8 52.8 22.3 51.9C18.8 51 15.2 51.7 12.5 49C9.8 46.3 10.5 42.7 9.6 39.2C8.7 35.7 6.2 33.1 6.2 29.2C6.2 25.4 8.6 22.6 9.5 19.1C10.4 15.6 9.7 12 12.4 9.3C15.1 6.6 18.7 7.3 22.2 6.4C25.6 5.5 28.2 3.2 32 3.2Z"
        transform="translate(0 2.8)"
        fill={`url(#${waxId})`}
        stroke={`url(#${goldId})`}
        strokeWidth="1.75"
      />

      {/* Embossed inner brass ring */}
      <circle
        cx="32"
        cy="32"
        r="21.2"
        stroke={`url(#${goldId})`}
        strokeOpacity="0.65"
        strokeWidth="1.2"
      />

      {/* Minimal folded envelope */}
      <rect
        x="19.5"
        y="24.5"
        width="25"
        height="17.5"
        rx="3.2"
        fill="#FDF6F0"
        fillOpacity="0.14"
        stroke="#FDF6F0"
        strokeWidth="1.85"
      />
      <path
        d="M20.6 26.2L31.1 34.1C31.65 34.5 32.35 34.5 32.9 34.1L43.4 26.2"
        stroke="#FDF6F0"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Glowing golden 4-point spark ("Fekra") rising above the envelope */}
      <path
        d="M32 13.5C32.55 17.2 34.2 18.85 37.9 19.4C34.2 19.95 32.55 21.6 32 25.3C31.45 21.6 29.8 19.95 26.1 19.4C29.8 18.85 31.45 17.2 32 13.5Z"
        fill={`url(#${goldId})`}
      />
    </svg>
  );
}

interface BrandLogoProps {
  variant?: "full" | "mark";
  size?: "sm" | "md" | "lg";
  theme?: "light" | "dark";
  showTagline?: boolean;
  compactOnMobile?: boolean;
}

export function BrandLogo({
  variant = "full",
  size = "md",
  theme = "light",
  showTagline = true,
  compactOnMobile = false,
}: BrandLogoProps) {
  const iconPx = size === "sm" ? 36 : size === "lg" ? 54 : 42;
  const titleClass =
    size === "sm" ? "text-xl" : size === "lg" ? "text-3xl" : "text-2xl";
  const inkColor = theme === "dark" ? "text-[#FDF6F0]" : "text-[var(--text-primary)]";
  const subColor = theme === "dark" ? "text-[#E4C8CF]" : "text-[var(--text-secondary)]";

  return (
    <span className="inline-flex shrink-0 items-center gap-2 select-none sm:gap-2.5">
      <BrandMark size={iconPx} className="shrink-0 drop-shadow-sm" />
      {variant === "full" ? (
        <span className="flex flex-col leading-none">
          <span className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className={`font-display font-bold tracking-tight ${titleClass} ${inkColor}`}>
              {APP_CONFIG.brandNameAr}
            </span>
            <span
              className={`text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--accent-gold-text)] opacity-85 ${
                compactOnMobile ? "hidden sm:inline" : ""
              }`}
              dir="ltr"
            >
              {APP_CONFIG.brandNameEn}
            </span>
          </span>
          {showTagline ? (
            <span
              className={`mt-1 whitespace-nowrap text-[11px] font-medium ${subColor} ${
                compactOnMobile ? "hidden sm:block" : ""
              }`}
            >
              هدايا تُحفظ للذكرى
            </span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}
