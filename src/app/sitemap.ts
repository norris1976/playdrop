import type { MetadataRoute } from "next";
import { effectiveStatus, games, utcTodayKey } from "@/data/games";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

/** Clamp an ISO date so sitemap lastmod is never after `today` (UTC). */
export function clampLastmodKey(dateKey: string, today = utcTodayKey()): string {
  return dateKey <= today ? dateKey : today;
}

export function gameLastmodKey(
  game: { releaseDate: string; updatedDate?: string },
  today = utcTodayKey(),
): string {
  return clampLastmodKey(game.updatedDate ?? game.releaseDate, today);
}

function lastmodDate(dateKey: string): Date {
  return new Date(`${dateKey}T00:00:00.000Z`);
}

export default function sitemap(): MetadataRoute.Sitemap {
  const today = utcTodayKey();
  const gameDates = games.map((game) => gameLastmodKey(game, today));
  const latest = gameDates.reduce((max, key) => (key > max ? key : max), gameDates[0] ?? today);
  const hubModified = lastmodDate(latest);
  return [
    {
      url: SITE_URL,
      lastModified: hubModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/archive`,
      lastModified: hubModified,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    ...games.map((game) => ({
      url: `${SITE_URL}/games/${game.slug}`,
      lastModified: lastmodDate(gameLastmodKey(game, today)),
      changeFrequency: "weekly" as const,
      priority: effectiveStatus(game, today) === "featured" ? 0.9 : 0.7,
    })),
  ];
}
