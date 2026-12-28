import Link from "next/link";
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
import { homeBreadcrumbJsonLd, websiteJsonLd } from "@/lib/schema";

export const revalidate = 3600;

export default function HomePage() {
  const featured = getFeaturedGame();
  return (
    <>
      <JsonLd data={websiteJsonLd()} />
      <JsonLd data={homeBreadcrumbJsonLd()} />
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
          <div className="grid gap-8 md:grid-cols-2 xl:grid-cols-4">
            {games.map((game) => (
              <GameCard key={game.slug} game={game} />
            ))}
          </div>
        </section>
        <HowItWorks />
        <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6" aria-labelledby="what-is-playdrop">
          <h2 id="what-is-playdrop" className="font-serif text-3xl tracking-wide sm:text-4xl">
            What is PLAYDROP?
          </h2>
          <p className="mt-3 max-w-3xl text-sm font-bold leading-relaxed text-ink-soft sm:text-base">
            PLAYDROP is a free weekly arcade of tiny browser games. Every Friday it publishes one Game of the Week.
            Daily puzzles reset at 00:00 UTC, so everyone shares the same seed that day. The Launch Collection stays
            unlocked:{" "}
            <Link href="/games/skim" className="underline decoration-ink/30 underline-offset-4">
              SKIM
            </Link>{" "}
            is daily stone-skipping,{" "}
            <Link href="/games/one-cut" className="underline decoration-ink/30 underline-offset-4">
              ONE CUT
            </Link>{" "}
            splits a shape with one swipe, and{" "}
            <Link href="/games/night-signal" className="underline decoration-ink/30 underline-offset-4">
              NIGHT SIGNAL
            </Link>{" "}
            is a lighthouse beam puzzle.{" "}
            <Link href="/games/sugarline" className="underline decoration-ink/30 underline-offset-4">
              SUGARLINE
            </Link>{" "}
            is the current Game of the Week: hold left or right and drift a candy highway. No download and no signup
            are required.
          </p>
        </section>
        <section className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-2">
          <NewsletterBox />
          <SponsorSlot />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
