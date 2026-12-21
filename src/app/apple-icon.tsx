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
          background: "#FFF3D6",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          border: "10px solid #1B1530",
          borderRadius: 36,
        }}
      >
        <div
          style={{
            width: 78,
            height: 104,
            background: "#FF4D8D",
            border: "8px solid #1B1530",
            borderRadius: "50% 50% 50% 50% / 62% 62% 38% 38%",
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "flex-end",
            padding: 10,
          }}
        >
          <div
            style={{
              width: 22,
              height: 22,
              background: "#FFD23F",
              border: "4px solid #1B1530",
              borderRadius: 999,
              display: "flex",
            }}
          />
        </div>
      </div>
    ),
    size,
  );
}
