import { SITE_URL } from "@/lib/site";

/** Plain-text site guide for answer engines. URLs follow `SITE_URL`. */
export function llmsTxt(): string {
  return `# PLAYDROP

> One new tiny browser game every week. Free in the browser. No download. No signup.

PLAYDROP is an editorial weekly arcade. Every Friday it publishes one tiny HTML5 game as the Game of the Week. During that week the game is free to play. After the week, a normal drop stays listed in the archive and its canvas locks. The three Launch Collection games are the exception: they stay playable permanently.

Canonical site: ${SITE_URL}
Archive: ${SITE_URL}/archive

## Launch collection

All three are playable now.

### SKIM — Week 1, Game of the Week
${SITE_URL}/games/skim

Daily stone-skipping. Pull back and release like a slingshot. A dotted arc previews the throw: mustard skips, coral plunks. Shallow fast entries skip (plip, plip, plip); steep entries sink. Three stones on a pond seeded by the UTC date, plus unlimited practice. Buoys, a duck, and lily pads score a bonus when a skip lands beside them. The run ends with a rank and a spoiler-free emoji trail. A 1080×1350 postcard PNG can be downloaded.

### ONE CUT — Week 2, Launch Unlocked
${SITE_URL}/games/one-cut

Daily single-swipe shape splitting. One drag splits the shape into two pieces. The goal is 50.0% / 50.0%. Five UTC-seeded silhouettes per daily run, one cut each, scored out of 500. A cut within 0.5 percentage points of half is RAZOR; within 2 points is CLEAN; within 5 is CLOSE; within 10 is FAIR; otherwise ROUGH. Area is measured with the shoelace formula after a Sutherland–Hodgman clip. Splits of 99.0% or better burst confetti. Unlimited practice. Share line looks like: ONE CUT #1 · 486/500, then ✂️ and five squares, then the best split.

### NIGHT SIGNAL — Week 3, Launch Unlocked
${SITE_URL}/games/night-signal

Daily lighthouse beam puzzle. Rotate lighthouses and mirror buoys so every boat is in a beam and no reef is. Three harbours per UTC day: Calm Cove, Foggy Strait, and Storm Sound. Cardinal lamps turn 90°. Diagonal lamps turn 45°. A slash mirror sends an east beam north; a backslash sends it south. Par is the fewest clockwise taps from the day's starting headings. Ranks: Harbour Master (on par), Keeper, Navigator, Deckhand. Practice harbours are generated only after a solver proves they can be cleared. Share line looks like: NIGHT SIGNAL #1 · 11 moves (Par 10), then a lighthouse and one emoji per harbour.

## Weekly format

- New game: Friday.
- Daily puzzles inside a game: reset at 00:00 UTC. Everyone shares the same seed that day.
- Archive lock: the usual state after a game's featured week. The Launch Collection does not lock.
- A single registry flag, ALL_GAMES_FREE, reopens every registered game.
- Newsletter: "Get next Friday's tiny game in your inbox." Delivery is prepared for Beehiiv or Kit.
- Sponsor: one quiet "Weekly drop partner" card. No banners or interstitials.

## Pages

- Home: ${SITE_URL}/
- Archive: ${SITE_URL}/archive
- Sitemap: ${SITE_URL}/sitemap.xml
- Robots: ${SITE_URL}/robots.txt
`;
}
