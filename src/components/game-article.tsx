import Link from "next/link";
import type { GameEntry } from "@/data/games";
import { otherPlayableGames, resolveTheme } from "@/data/games";
import { FaqAccordion } from "@/components/faq-accordion";

export function GameArticle({ game }: { game: GameEntry }) {
  const theme = resolveTheme(game);
  return (
    <article id="how-to-play" className="border-t-[3px] border-ink bg-paper">
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <p className="kicker">
          Week {String(game.weekNumber).padStart(2, "0")} · {game.genre}
        </p>
        <h1
          className="mt-3 font-serif text-5xl tracking-wide sm:text-6xl"
          style={{ textShadow: `4px 4px 0 ${theme.accent}` }}
        >
          {game.title}
        </h1>
        <p className="mt-4 text-lg font-extrabold leading-relaxed text-ink-soft">{game.tagline}</p>

        <h2 className="mt-12 font-serif text-3xl">How to play</h2>
        <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm font-bold leading-relaxed sm:text-base">
          {game.howToPlay.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>

        <h2 className="mt-12 font-serif text-3xl">Daily rules</h2>
        <ul className="mt-4 space-y-3 text-sm font-bold leading-relaxed sm:text-base">
          {game.dailyRules.map((rule) => (
            <li key={rule} className="border-l-[6px] pl-3" style={{ borderColor: theme.accent }}>
              {rule}
            </li>
          ))}
        </ul>

        <h2 className="mt-12 font-serif text-3xl">Controls</h2>
        <dl className="mt-4 overflow-hidden rounded-[20px] border-[3px] border-ink shadow-[0_6px_0_var(--color-ink)]">
          {game.controls.map((control) => (
            <div key={control.label} className="grid gap-1 border-b-[3px] border-ink px-4 py-3 last:border-b-0 sm:grid-cols-[9rem_1fr]">
              <dt className="font-extrabold">{control.label}</dt>
              <dd className="text-sm font-bold leading-relaxed text-ink-soft">{control.detail}</dd>
            </div>
          ))}
        </dl>

        <h2 className="mt-12 font-serif text-3xl">FAQ</h2>
        <div className="mt-4">
          <FaqAccordion items={game.faq} />
        </div>

        <MorePlaydropGames currentSlug={game.slug} />
      </div>
    </article>
  );
}

function MorePlaydropGames({ currentSlug }: { currentSlug: string }) {
  const others = otherPlayableGames(currentSlug);
  return (
    <nav className="mt-12" aria-labelledby="more-playdrop-games">
      <h2 id="more-playdrop-games" className="font-serif text-3xl">
        More PLAYDROP games
      </h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {others.map((other) => {
          const theme = resolveTheme(other);
          return (
            <li key={other.slug}>
              <Link
                href={`/games/${other.slug}`}
                className="flex min-h-16 items-center justify-between gap-3 rounded-[20px] border-[3px] border-ink bg-paper px-4 py-3 shadow-[0_6px_0_var(--color-ink)]"
              >
                <span>
                  <span className="block font-serif text-2xl leading-none">{other.title}</span>
                  <span className="mt-1 block text-sm font-bold text-ink-soft">{other.tagline}</span>
                </span>
                <span
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-[3px] border-ink font-serif text-sm"
                  style={{ background: theme.accent }}
                  aria-hidden="true"
                >
                  ▶
                </span>
              </Link>
            </li>
          );
        })}
        <li>
          <Link
            href="/archive"
            className="flex min-h-16 items-center justify-between gap-3 rounded-[20px] border-[3px] border-ink bg-butter px-4 py-3 shadow-[0_6px_0_var(--color-ink)]"
          >
            <span>
              <span className="block font-serif text-2xl leading-none">Archive</span>
              <span className="mt-1 block text-sm font-bold text-ink-soft">Every PLAYDROP weekly drop.</span>
            </span>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-[3px] border-ink bg-paper font-serif text-sm" aria-hidden="true">
              →
            </span>
          </Link>
        </li>
      </ul>
    </nav>
  );
}
