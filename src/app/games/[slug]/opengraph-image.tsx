import { getGame } from "@/data/games";
import { ogSize, renderOg } from "@/lib/og";

export const alt = "PLAYDROP game";
export const size = ogSize;
export const contentType = "image/png";

export default async function GameOpenGraph({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const game = getGame(slug);
  if (!game) {
    return renderOg({
      kicker: "PLAYDROP",
      title: "PLAYDROP",
      subtitle: "One new tiny browser game every week.",
      accent: "#171A1D",
    });
  }
  return renderOg({
    kicker: `WEEK ${String(game.weekNumber).padStart(2, "0")} · ${game.genre.toUpperCase()}`,
    title: game.title,
    subtitle: game.tagline,
    accent: game.accentColor,
    theme: game.slug === "night-signal" ? "night" : game.slug === "sugarline" ? "candy" : "paper",
  });
}
