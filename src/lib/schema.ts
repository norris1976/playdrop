import { type GameEntry, utcTodayKey } from "@/data/games";
import { SITE_NAME, SITE_URL, absoluteUrl } from "@/lib/site";

const publisherId = `${SITE_URL}/#organization`;

function publisher() {
  return {
    "@type": "Organization" as const,
    "@id": publisherId,
    name: SITE_NAME,
    url: SITE_URL,
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
    description:
      "PLAYDROP publishes one free tiny browser game every Friday. No download and no signup.",
    inLanguage: "en",
    publisher: publisher(),
  };
}

export function publishedDate(releaseDate: string, today = utcTodayKey()): string {
  return releaseDate <= today ? releaseDate : today;
}

export function breadcrumbJsonLd(crumbs: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => {
      const url = absoluteUrl(crumb.path);
      return {
        "@type": "ListItem",
        position: index + 1,
        name: crumb.name,
        item: url,
      };
    }),
  };
}

export function homeBreadcrumbJsonLd() {
  return breadcrumbJsonLd([{ name: "Home", path: "/" }]);
}

export function gameBreadcrumbJsonLd(game: GameEntry) {
  return breadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: game.title, path: `/games/${game.slug}` },
  ]);
}

export function archiveBreadcrumbJsonLd() {
  return breadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Archive", path: "/archive" },
  ]);
}

export function collectionJsonLd(games: GameEntry[]) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "PLAYDROP archive",
    url: absoluteUrl("/archive"),
    description:
      "Every PLAYDROP weekly drop, including the permanently unlocked launch collection.",
    mainEntity: {
      "@type": "ItemList",
      itemListElement: games.map((game, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: absoluteUrl(`/games/${game.slug}`),
        name: game.title,
      })),
    },
  };
}

export function gameJsonLd(game: GameEntry) {
  const url = absoluteUrl(`/games/${game.slug}`);
  const offers = {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
    availability: "https://schema.org/InStock",
  };
  const crumbs = gameBreadcrumbJsonLd(game);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "VideoGame",
        "@id": `${url}#game`,
        name: game.title,
        url,
        description: game.seoDescription,
        genre: game.genre,
        playMode: "SinglePlayer",
        gamePlatform: "Web browser",
        operatingSystem: "Any",
        applicationCategory: "Game",
        inLanguage: "en",
        datePublished: publishedDate(game.releaseDate),
        isAccessibleForFree: true,
        image: absoluteUrl(`/games/${game.slug}/opengraph-image`),
        offers,
        publisher: publisher(),
      },
      {
        "@type": "WebApplication",
        name: game.title,
        url,
        description: game.seoDescription,
        applicationCategory: "Game",
        operatingSystem: "Any",
        browserRequirements: "Requires a modern browser with HTML5 Canvas and JavaScript.",
        offers,
        image: absoluteUrl(`/games/${game.slug}/opengraph-image`),
      },
      {
        "@type": "FAQPage",
        mainEntity: game.faq.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: { "@type": "Answer", text: item.answer },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: crumbs.itemListElement,
      },
    ],
  };
}
