import { ImageResponse } from "next/og";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: "16px",
          background: "#1D090F",
        }}
      >
        <svg width="56" height="56" viewBox="0 0 64 64" fill="none">
          <circle cx="32" cy="32" r="26" fill="#8E1F3F" stroke="#D4A657" strokeWidth="2.5" />
          <circle cx="32" cy="32" r="20.5" stroke="#F5DC9F" strokeOpacity="0.6" strokeWidth="1.2" />
          <rect x="19.5" y="25" width="25" height="17" rx="3" stroke="#FDF6F0" strokeWidth="2.2" />
          <path d="M21 27L32 35L43 27" stroke="#FDF6F0" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M32 13.5L33.5 18.5L38.5 20L33.5 21.5L32 26.5L30.5 21.5L25.5 20L30.5 18.5Z" fill="#F5DC9F" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
