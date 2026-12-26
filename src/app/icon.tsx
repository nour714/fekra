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
          borderRadius: "9999px",
          background: "radial-gradient(circle at 30% 25%, #8E1F3F 0%, #4A1221 100%)",
          border: "4px solid #D9B16C",
          color: "#FDF6F0",
          fontSize: 34,
          fontWeight: 700,
        }}
      >
        F
      </div>
    ),
    { ...size }
  );
}
