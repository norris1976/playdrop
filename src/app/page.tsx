import { GameCard } from "@/components/game-card";
import { HeroStage } from "@/components/hero-stage";
import { HowItWorks } from "@/components/how-it-works";
import { JsonLd } from "@/components/json-ld";
import { LineupStatus } from "@/components/lineup-status";
import { NewsletterBox } from "@/components/newsletter-box";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SponsorSlot } from "@/components/sponsor-slot";
import { games, getFeaturedGame } from "@/data/games";
import { websiteJsonLd } from "@/lib/schema";

export default function HomePage() {
  const featured = getFeaturedGame();
  return (
    <>
      <JsonLd data={websiteJsonLd()} />
      <SiteHeader />
      <main>
        <HeroStage game={featured} />
        <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6" aria-labelledby="lineup-heading">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <h2 id="lineup-heading" className="font-serif text-4xl tracking-wide sm:text-5xl">
              TODAY&apos;S LINEUP
            </h2>
            <LineupStatus />
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {games.map((game) => (
              <GameCard key={game.slug} game={game} />
            ))}
          </div>
        </section>
        <HowItWorks />
        <section className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-2">
          <NewsletterBox />
          <SponsorSlot />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
