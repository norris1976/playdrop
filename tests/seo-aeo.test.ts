import assert from "node:assert/strict";
import { test } from "node:test";
import sitemap from "../src/app/sitemap";
import { games, getFeaturedGame, getGame, utcTodayKey } from "../src/data/games";
import { llmsTxt } from "../src/lib/llms";
import { archiveBreadcrumbJsonLd, gameJsonLd, homeBreadcrumbJsonLd, publishedDate } from "../src/lib/schema";

function walk(value: unknown, visit: (node: unknown) => void) {
  visit(value);
  if (Array.isArray(value)) {
    for (const item of value) walk(item, visit);
    return;
  }
  if (value && typeof value === "object") {
    for (const nested of Object.values(value)) walk(nested, visit);
  }
}

function assertCleanJsonLd(data: unknown) {
  const encoded = JSON.stringify(data);
  assert.equal(encoded.includes("undefined"), false);
  const parsed = JSON.parse(encoded) as unknown;
  walk(data, (node) => {
    if (node && typeof node === "object" && !Array.isArray(node)) {
      for (const [key, nested] of Object.entries(node)) {
        assert.notEqual(nested, undefined, `undefined field ${key}`);
      }
    }
  });
  return parsed;
}

test("generated llms.txt tracks current SKIM copy and drops internal notes", () => {
  const text = llmsTxt().toLowerCase();
  assert.equal(text.includes("tap"), true);
  assert.equal(text.includes("wind"), true);
  assert.equal(text.includes("mustard"), false);
  assert.equal(text.includes("coral"), false);
  assert.equal(text.includes("all_games_free"), false);
  assert.equal(text.includes("beehiiv"), false);
  assert.equal(llmsTxt().includes("/llms.txt"), true);
  assert.equal(llmsTxt().includes("Site facts"), true);
});

test("sitemap lastmod dates are never in the future", () => {
  const today = utcTodayKey();
  const entries = sitemap();
  assert.ok(entries.length >= 5);
  for (const entry of entries) {
    const modified = entry.lastModified;
    assert.ok(modified, entry.url);
    const date = modified instanceof Date ? modified : new Date(modified);
    const key = date.toISOString().slice(0, 10);
    assert.ok(key <= today, `${entry.url} lastmod ${key} is after ${today}`);
    assert.ok(date.getTime() <= Date.now() + 1000, `${entry.url} lastmod is in the future`);
  }
  const night = games.find((game) => game.slug === "night-signal");
  assert.ok(night);
  assert.equal(night.releaseDate, "2027-01-01");
  const sugar = games.find((game) => game.slug === "sugarline");
  assert.ok(sugar);
  assert.equal(sugar.releaseDate, "2026-12-25");
  assert.equal(games.find((game) => game.slug === "skim")?.updatedDate, "2026-12-24");
  assert.equal(games.find((game) => game.slug === "night-signal")?.updatedDate, "2026-12-24");
  assert.equal(sitemap().some((entry) => String(entry.url).endsWith("/games/sugarline")), true);
});

test("BreadcrumbList JSON-LD is present on game and archive graphs", () => {
  const skim = getGame("skim");
  assert.ok(skim);
  const gameLd = assertCleanJsonLd(gameJsonLd(skim)) as {
    "@graph": Array<Record<string, unknown>>;
  };
  const crumbs = gameLd["@graph"].find((node) => node["@type"] === "BreadcrumbList") as
    | {
        itemListElement: Array<{ "@type": string; position: number; name: string; item: string }>;
      }
    | undefined;
  assert.ok(crumbs);
  assert.equal(crumbs.itemListElement.length, 2);
  assert.equal(crumbs.itemListElement[0]?.name, "Home");
  assert.equal(crumbs.itemListElement[0]?.position, 1);
  assert.equal(crumbs.itemListElement[1]?.name, "SKIM");
  assert.equal(crumbs.itemListElement[1]?.position, 2);
  assert.match(crumbs.itemListElement[1]?.item ?? "", /\/games\/skim$/);

  const video = gameLd["@graph"].find((node) => node["@type"] === "VideoGame") as
    | {
        datePublished?: string;
        isAccessibleForFree?: boolean;
        publisher?: { "@id"?: string };
      }
    | undefined;
  assert.ok(video);
  assert.equal(video.datePublished, publishedDate(skim.releaseDate));
  const night = getGame("night-signal");
  assert.ok(night);
  const nightLd = gameJsonLd(night) as { "@graph": Array<Record<string, unknown>> };
  const nightVideo = nightLd["@graph"].find((node) => node["@type"] === "VideoGame") as { datePublished?: string };
  assert.ok(nightVideo.datePublished);
  assert.ok(nightVideo.datePublished <= utcTodayKey());
  assert.equal(nightVideo.datePublished, publishedDate(night.releaseDate));
  assert.equal(video.isAccessibleForFree, true);
  assert.equal(typeof video.publisher?.["@id"], "string");

  const archive = assertCleanJsonLd(archiveBreadcrumbJsonLd()) as {
    "@type": string;
    itemListElement: Array<{ name: string; position: number; item: string }>;
  };
  assert.equal(archive["@type"], "BreadcrumbList");
  assert.equal(archive.itemListElement[0]?.name, "Home");
  assert.equal(archive.itemListElement[1]?.name, "Archive");
  assert.equal(archive.itemListElement[1]?.position, 2);
  assert.match(archive.itemListElement[1]?.item ?? "", /\/archive$/);

  const home = assertCleanJsonLd(homeBreadcrumbJsonLd()) as {
    itemListElement: Array<{ name: string; item: string }>;
  };
  assert.equal(home.itemListElement[0]?.name, "Home");
  assert.match(home.itemListElement[0]?.item ?? "", /\/$/);
});

test("featured game follows the latest UTC release date", () => {
  assert.equal(getFeaturedGame("2026-12-24").slug, "skim");
  assert.equal(getFeaturedGame("2026-12-25").slug, "sugarline");
  assert.equal(getFeaturedGame("2026-12-28").slug, "sugarline");
  assert.equal(getFeaturedGame("2027-01-01").slug, "sugarline");
});

test("llms.txt lists SUGARLINE how-to-play and FAQ", () => {
  const text = llmsTxt();
  assert.equal(text.includes("SUGARLINE"), true);
  assert.equal(text.includes("/games/sugarline"), true);
  assert.equal(text.includes("How do I drift in SUGARLINE?"), true);
  assert.equal(text.includes("Hold the left half"), true);
});
