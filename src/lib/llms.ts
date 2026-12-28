import { effectiveStatus, games, statusLabel } from "@/data/games";
import { SITE_URL } from "@/lib/site";

function bullets(lines: string[]): string {
  return lines.map((line) => `- ${line}`).join("\n");
}

function gameSection(game: (typeof games)[number]): string {
  const status = statusLabel(effectiveStatus(game));
  const controls = game.controls.map((control) => `${control.label}: ${control.detail}`);
  const faq = game.faq.map((item) => `Q: ${item.question}\nA: ${item.answer}`).join("\n\n");
  return `### ${game.title} — Week ${game.weekNumber}, ${status}
${SITE_URL}/games/${game.slug}

${game.tagline}

How to play:
${bullets(game.howToPlay)}

Daily rules:
${bullets(game.dailyRules)}

Controls:
${bullets(controls)}

FAQ:
${faq}`;
}

/** Plain-text site guide for answer engines. URLs follow `SITE_URL`. */
export function llmsTxt(): string {
  const launchSlugs = new Set(["skim", "one-cut", "night-signal"]);
  const launch = games.filter((game) => launchSlugs.has(game.slug)).map((game) => gameSection(game)).join("\n\n");
  const weekly = games.filter((game) => !launchSlugs.has(game.slug)).map((game) => gameSection(game)).join("\n\n");
  return `# PLAYDROP

> One new tiny browser game every week. Free in the browser. No download. No signup.

## Site facts

PLAYDROP is an editorial weekly arcade of tiny HTML5 browser games. Every Friday it publishes one Game of the Week. Daily puzzles inside a game reset at 00:00 UTC, and everyone shares the same seed that day. The Launch Collection — SKIM, ONE CUT, and NIGHT SIGNAL — stays unlocked. PLAYDROP is free and no signup is required.

Canonical site: ${SITE_URL}
Archive: ${SITE_URL}/archive

## Launch collection

All three Launch Collection games are playable now.

${launch}

## Weekly drops

${weekly || "The next Friday drop is not listed yet."}

## Weekly format

- New game: Friday, as the Game of the Week.
- Daily puzzles inside a game: reset at 00:00 UTC. Everyone shares the same seed that day.
- Archive lock: the usual state after a game's featured week. The Launch Collection does not lock.
- Newsletter: "Get next Friday's tiny game in your inbox."
- Sponsor: one quiet "Weekly drop partner" card. No banners or interstitials.

## Pages

- Home: ${SITE_URL}/
- Archive: ${SITE_URL}/archive
- llms.txt: ${SITE_URL}/llms.txt
- Sitemap: ${SITE_URL}/sitemap.xml
- Robots: ${SITE_URL}/robots.txt
`;
}
