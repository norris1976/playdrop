import { renderOg, ogSize } from "@/lib/og";

export const alt = "PLAYDROP archive";
export const size = ogSize;
export const contentType = "image/png";

export default function ArchiveOpenGraph() {
  return renderOg({
    kicker: "ARCHIVE",
    title: "Every Friday drop",
    subtitle: "The launch three stay unlocked. Later games rest here.",
    accent: "#D95D39",
  });
}
