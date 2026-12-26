import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: "40px",
          background: "radial-gradient(circle at 25% 20%, #4C1223 0%, #1D090F 100%)",
        }}
      >
        <svg width="144" height="144" viewBox="0 0 64 64" fill="none">
          <circle cx="32" cy="32" r="26" fill="#8E1F3F" stroke="#D4A657" strokeWidth="2.2" />
          <circle cx="32" cy="32" r="20.8" stroke="#F5DC9F" strokeOpacity="0.65" strokeWidth="1.2" />
          <rect x="19.5" y="25" width="25" height="17" rx="3" fill="#FDF6F0" fillOpacity="0.14" stroke="#FDF6F0" strokeWidth="2" />
          <path d="M21 27L32 35L43 27" stroke="#FDF6F0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M32 13.5L33.5 18.5L38.5 20L33.5 21.5L32 26.5L30.5 21.5L25.5 20L30.5 18.5Z" fill="#F5DC9F" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
