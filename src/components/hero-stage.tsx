import Link from "next/link";
import type { GameEntry } from "@/data/games";
import { resolveTheme } from "@/data/games";
import { DailyCountdown } from "@/components/daily-countdown";
import { DailyStamp } from "@/components/daily-stamp";
import { GameThumb } from "@/components/thumbs";

function PlayNow({ href }: { href: string }) {
  return (
    <div>
      <Link href={href} className="play-now btn w-full lg:w-auto lg:min-w-[280px] lg:px-10">
        <span aria-hidden="true">▶</span> PLAY NOW
      </Link>
      <p className="mt-2 text-center font-mono text-[0.68rem] font-bold lg:text-left">Free · No signup · ~1 min</p>
    </div>
  );
}

export function HeroStage({ game }: { game: GameEntry }) {
  const theme = resolveTheme(game);
  const week = String(game.weekNumber).padStart(2, "0");
  const href = `/games/${game.slug}`;
  return (
    <section
      id="spotlight"
      className="mx-auto w-full max-w-6xl overflow-x-clip px-4 py-3 lg:grid lg:grid-cols-[minmax(0,1fr)_560px] lg:items-center lg:gap-10 lg:px-6 lg:py-8"
      aria-labelledby="hero-title"
    >
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="sticker -rotate-3 bg-lemon">Game of the Week · Week {week}</span>
          <DailyStamp />
        </div>
        <p className="mt-2 text-base font-extrabold text-ink sm:text-lg">One tiny game. Every Friday.</p>
        <h1
          id="hero-title"
          className="mt-1 font-serif text-6xl leading-[0.85] tracking-wide sm:text-7xl lg:text-8xl"
          style={{ textShadow: `4px 4px 0 ${theme.accent}` }}
        >
          {game.title}
        </h1>
        <p className="mt-2 line-clamp-1 max-w-xl text-sm font-extrabold text-ink-soft sm:text-base">{game.tagline}</p>
        <div className="mt-4 hidden lg:block">
          <PlayNow href={href} />
          <DailyCountdown />
        </div>
      </div>
      <div className="relative mt-3 lg:mt-0">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-8 -z-10 rounded-full bg-[radial-gradient(circle_at_50%_45%,var(--color-tangerine),var(--color-lemon)_42%,transparent_72%)] opacity-80 blur-2xl"
        />
        <Link href={href} className="hero-frame relative block overflow-hidden bg-ink" aria-label={`Play ${game.title}`}>
          <GameThumb slug={game.slug} rich />
          <span className="play-puck absolute bottom-3 right-3" aria-hidden="true">
            ▶
          </span>
        </Link>
      </div>
      <div className="mt-3 lg:hidden">
        <PlayNow href={href} />
        <DailyCountdown />
      </div>
    </section>
  );
}
