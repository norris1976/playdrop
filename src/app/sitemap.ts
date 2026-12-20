import type { MetadataRoute } from "next";
import { games } from "@/data/games";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    {
      url: SITE_URL,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/archive`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    ...games.map((game) => ({
      url: `${SITE_URL}/games/${game.slug}`,
      lastModified: new Date(`${game.releaseDate}T00:00:00.000Z`),
      changeFrequency: "weekly" as const,
      priority: game.status === "featured" ? 0.9 : 0.7,
    })),
  ];
}
