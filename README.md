# PLAYDROP

One new tiny browser game every week. Free in the browser. No download. No signup.

The launch collection is playable now:

- [SKIM](/games/skim) — daily stone-skipping.
- [ONE CUT](/games/one-cut) — one swipe to split a shape in half.
- [NIGHT SIGNAL](/games/night-signal) — rotate lighthouse beams, light the boats, miss the reefs.

Game of the Week:

- [SUGARLINE](/games/sugarline) — hold left or right and drift a candy highway.

## Develop

```bash
npm install
npm run dev
```

Production:

```bash
npm run build
npm run start
```

Set `NEXT_PUBLIC_SITE_URL` to the public origin (no trailing slash) so canonical URLs, Open Graph, the sitemap, `robots.txt`, JSON-LD, share lines, and `/llms.txt` match the domain. When the variable is unset, the site uses `https://playdrop-seven.vercel.app`.

## Add a Friday game

1. Build the canvas game and register it in `src/data/games.ts`.
2. Give it a slug, week number, release date, and `status`.
3. Routes, archive cards, sitemap, and JSON-LD all read that registry.
4. While it is the current week, set `status: "featured"` and `playable: true`. Move the previous featured game off `"featured"`.
5. When its week ends, set `status: "archived-locked"` and `playable: false`. The archive shows the locked card. The three launch games stay `playable: true`.

`ALL_GAMES_FREE` at the top of `src/data/games.ts` reopens every registered game in one line.

## Newsletter and the partner card

The Friday letter saves an address on this device inside `subscribeToDrop` (`src/lib/newsletter.ts`). Replace that function with a Beehiiv or Kit request when the list is ready.

The Weekly Drop Partner card is a single quiet placement. It is not an ad network slot.

## Deploy on Vercel

Import `norris1976/playdrop`. Framework preset: Next.js. The public origin defaults to `https://playdrop-seven.vercel.app`. When a custom domain is connected, set `NEXT_PUBLIC_SITE_URL` to that origin and redeploy. Canonical tags, Open Graph and Twitter URLs, the sitemap, `robots.txt`, JSON-LD, in-game share links, and `/llms.txt` all read that one value.
