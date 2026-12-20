import type { GameEntry } from "@/data/games";
import { FaqAccordion } from "@/components/faq-accordion";

export function GameArticle({ game }: { game: GameEntry }) {
  return (
    <article id="how-to-play" className="border-t-2 border-ink bg-paper">
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <p className="kicker">
          Week {String(game.weekNumber).padStart(2, "0")} · {game.genre}
        </p>
        <h1 className="mt-3 font-serif text-5xl font-semibold tracking-tight sm:text-6xl">{game.title}</h1>
        <p className="mt-4 text-lg leading-relaxed text-ink-soft">{game.tagline}</p>

        <h2 className="mt-12 font-serif text-3xl font-semibold">How to play</h2>
        <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm leading-relaxed sm:text-base">
          {game.howToPlay.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>

        <h2 className="mt-12 font-serif text-3xl font-semibold">Daily rules</h2>
        <ul className="mt-4 space-y-3 text-sm leading-relaxed sm:text-base">
          {game.dailyRules.map((rule) => (
            <li key={rule} className="border-l-2 border-ink pl-3">
              {rule}
            </li>
          ))}
        </ul>

        <h2 className="mt-12 font-serif text-3xl font-semibold">Controls</h2>
        <dl className="mt-4 divide-y-2 divide-ink border-2 border-ink">
          {game.controls.map((control) => (
            <div key={control.label} className="grid gap-1 px-4 py-3 sm:grid-cols-[9rem_1fr]">
              <dt className="font-semibold">{control.label}</dt>
              <dd className="text-sm leading-relaxed text-ink-soft">{control.detail}</dd>
            </div>
          ))}
        </dl>

        <h2 className="mt-12 font-serif text-3xl font-semibold">FAQ</h2>
        <div className="mt-4">
          <FaqAccordion items={game.faq} />
        </div>
      </div>
    </article>
  );
}
