import { ImageResponse } from "next/og";
import { APP_CONFIG } from "@/lib/config";

export const alt = `${APP_CONFIG.brandNameAr} — منصة الهدايا الرقمية التفاعلية`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "radial-gradient(circle at 20% 20%, #4C1223 0%, #1D090F 58%, #120509 100%)",
          color: "#FDF6F0",
          padding: "60px",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: "28px",
            border: "2px solid rgba(217, 177, 108, 0.35)",
            borderRadius: "32px",
            display: "flex",
          }}
        />
        <svg width="128" height="128" viewBox="0 0 64 64" fill="none" style={{ marginBottom: "24px" }}>
          <circle cx="32" cy="32" r="26" fill="#8E1F3F" stroke="#D4A657" strokeWidth="2.2" />
          <circle cx="32" cy="32" r="20.8" stroke="#F5DC9F" strokeOpacity="0.65" strokeWidth="1.2" />
          <rect x="19.5" y="25" width="25" height="17" rx="3" fill="#FDF6F0" fillOpacity="0.14" stroke="#FDF6F0" strokeWidth="2" />
          <path d="M21 27L32 35L43 27" stroke="#FDF6F0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M32 13.5L33.5 18.5L38.5 20L33.5 21.5L32 26.5L30.5 21.5L25.5 20L30.5 18.5Z" fill="#F5DC9F" />
        </svg>
        <div
          style={{
            fontSize: 64,
            fontWeight: 700,
            color: "#FDF6F0",
            letterSpacing: "-0.02em",
            textAlign: "center",
          }}
        >
          Fekra — Interactive Digital Gifts
        </div>
        <div
          style={{
            marginTop: "18px",
            fontSize: 28,
            color: "#E4C8CF",
            textAlign: "center",
          }}
        >
          Wax-Sealed Envelopes · Secret Word · Voice Note · Time Capsule · QR Code
        </div>
        <div
          style={{
            marginTop: "36px",
            padding: "12px 32px",
            borderRadius: "9999px",
            background: "#C89B54",
            color: "#1D090F",
            fontSize: 24,
            fontWeight: 700,
          }}
        >
          fekragifts.vercel.app
        </div>
      </div>
    ),
    { ...size }
  );
}
