import { renderOg, ogSize } from "@/lib/og";

export const alt = "PLAYDROP — One new tiny browser game every week";
export const size = ogSize;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return renderOg({
    kicker: "A WEEKLY DROP",
    title: "PLAYDROP",
    subtitle: "One new tiny browser game every Friday. Free. No signup.",
    accent: "#1F6F78",
  });
}
