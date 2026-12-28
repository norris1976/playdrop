export const SITE_NAME = "PLAYDROP";
export const SITE_TAGLINE = "One new tiny browser game every week";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://playdrop-seven.vercel.app"
).replace(/\/$/, "");

export const SITE_DESCRIPTION =
  "PLAYDROP is a free weekly arcade of tiny browser games. Every Friday brings a new Game of the Week — no download, no signup. The launch collection (SKIM, ONE CUT, and NIGHT SIGNAL) stays unlocked. SUGARLINE is the current candy-highway racer.";

export function absoluteUrl(path = "/"): string {
  if (path.startsWith("http")) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
