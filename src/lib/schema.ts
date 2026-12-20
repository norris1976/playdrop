import type { GameEntry } from "@/data/games";
import { SITE_NAME, SITE_URL, absoluteUrl } from "@/lib/site";

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
    description:
      "PLAYDROP publishes one free tiny browser game every Friday. No download and no signup.",
    inLanguage: "en",
    publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
  };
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
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "VideoGame",
        name: game.title,
        url,
        description: game.seoDescription,
        genre: game.genre,
        playMode: "SinglePlayer",
        gamePlatform: "Web browser",
        operatingSystem: "Any",
        applicationCategory: "Game",
        inLanguage: "en",
        image: absoluteUrl(`/games/${game.slug}/opengraph-image`),
        offers,
        publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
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
    ],
  };
}
