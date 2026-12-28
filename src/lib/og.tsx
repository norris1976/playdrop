import { ImageResponse } from "next/og";

export const ogSize = { width: 1200, height: 630 };

export function renderOg(options: {
  kicker: string;
  title: string;
  subtitle: string;
  accent: string;
  theme?: "paper" | "night" | "candy";
}) {
  const night = options.theme === "night";
  const candy = options.theme === "candy";
  const paper = night ? "#0B1724" : candy ? "#FF8FB8" : "#FBF8F3";
  const ink = night ? "#EDE6D6" : "#171A1D";
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: paper,
          color: ink,
          padding: 48,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: "100%",
            height: "100%",
            border: `6px solid ${ink}`,
            padding: 48,
            background: paper,
          }}
        >
          <div style={{ display: "flex", fontSize: 24, letterSpacing: 6 }}>{options.kicker}</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 108, lineHeight: 1, fontWeight: 700 }}>
              {options.title}
            </div>
            <div style={{ display: "flex", marginTop: 24, fontSize: 32, maxWidth: 860 }}>
              {options.subtitle}
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", fontSize: 28, fontWeight: 700 }}>PLAYDROP</div>
            <div style={{ display: "flex", width: 180, height: 16, background: options.accent }} />
          </div>
        </div>
      </div>
    ),
    ogSize,
  );
}
