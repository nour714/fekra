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
        <div
          style={{
            width: "110px",
            height: "110px",
            borderRadius: "9999px",
            background: "radial-gradient(circle at 30% 25%, #8E1B31, #340A15)",
            border: "4px solid #D9B16C",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 52,
            fontWeight: 700,
            color: "#FFF7EB",
            marginBottom: "28px",
          }}
        >
          F
        </div>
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
