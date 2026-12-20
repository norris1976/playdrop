import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: 180,
          height: 180,
          background: "#FBF8F3",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          color: "#171A1D",
          border: "8px solid #171A1D",
        }}
      >
        <div style={{ display: "flex", fontSize: 72, fontWeight: 700 }}>P</div>
        <div style={{ display: "flex", width: 84, height: 10, background: "#1F6F78", marginTop: 8 }} />
      </div>
    ),
    size,
  );
}
