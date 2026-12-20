import Link from "next/link";
import { GameCard, LockedGameCard } from "@/components/game-card";
import { JsonLd } from "@/components/json-ld";
import { NewsletterBox } from "@/components/newsletter-box";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SponsorSlot } from "@/components/sponsor-slot";
import { HeroLake } from "@/components/thumbs";
import { WeeklyFormatNote } from "@/components/weekly-format-note";
import { games, getFeaturedGame, lockedDropExample, statusLabel } from "@/data/games";
import { formatLongDate } from "@/lib/daily";
import { websiteJsonLd } from "@/lib/schema";

export default function HomePage() {
  const featured = getFeaturedGame();
  return (
    <>
      <JsonLd data={websiteJsonLd()} />
      <SiteHeader />
      <main className="paper-grain">
        <section id="spotlight" className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:py-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="kicker">
              Week {String(featured.weekNumber).padStart(2, "0")} · {statusLabel(featured.status)}
            </p>
            <h1 className="mt-3 font-serif text-6xl font-semibold leading-[0.9] tracking-tight sm:text-8xl">
              {featured.title}
            </h1>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-ink-soft">{featured.tagline}</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link href={`/games/${featured.slug}`} className="btn">
                Play now — free, no signup
              </Link>
              <p className="text-sm font-medium">3 stones · UTC daily pond · about a minute</p>
            </div>
            <p className="mt-4 text-sm text-ink-soft">
              Released {formatLongDate(featured.releaseDate)}. A new tiny game every Friday.
            </p>
          </div>
          <div className="lg:col-span-6">
            <div className="ink-card overflow-hidden" style={{ borderTop: `10px solid ${featured.accentColor}` }}>
              <HeroLake />
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-6 sm:px-6" aria-labelledby="launch-heading">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="kicker">Launch collection</p>
              <h2 id="launch-heading" className="mt-2 font-serif text-4xl font-semibold">
                Three games, all playable.
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-ink-soft">
              Normally only the current Game of the Week is playable, and past games wait in the
              archive. These three stay unlocked.
            </p>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {games.map((game) => (
              <GameCard key={game.slug} game={game} />
            ))}
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-5 px-4 py-8 sm:px-6 lg:grid-cols-2">
          <WeeklyFormatNote />
          <LockedGameCard game={lockedDropExample} specimen />
        </section>

        <section className="mx-auto grid max-w-6xl gap-5 px-4 pb-14 sm:px-6 lg:grid-cols-2">
          <SponsorSlot />
          <NewsletterBox />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
