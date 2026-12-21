import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: 32,
          height: 32,
          background: "#FFF3D6",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          border: "2px solid #1B1530",
          borderRadius: 8,
        }}
      >
        <div
          style={{
            width: 14,
            height: 18,
            background: "#FF4D8D",
            border: "2px solid #1B1530",
            borderRadius: "50% 50% 50% 50% / 62% 62% 38% 38%",
            display: "flex",
          }}
        />
      </div>
    ),
    size,
  );
}
