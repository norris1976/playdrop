import Link from "next/link";
import type { GameCardData } from "@/data/games";
import { isPlayable, statusLabel } from "@/data/games";
import { formatLongDate } from "@/lib/daily";
import { GameThumb } from "@/components/thumbs";

export function LockedGameCard({
  game,
  specimen = false,
}: {
  game: GameCardData;
  specimen?: boolean;
}) {
  return (
    <article className="ink-card flex h-full flex-col overflow-hidden" aria-label={`${game.title}, archived and locked`}>
      <div className="relative border-b-2 border-ink bg-[#E7E1D6]">
        <div className="aspect-[16/9] opacity-60 grayscale">
          <GameThumb slug={game.slug} />
        </div>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="ink-card-tight bg-paper px-3 py-2 font-serif text-lg">Locked</span>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex flex-wrap gap-2">
          <span className="pill">{statusLabel(game.status)}</span>
          <span className="pill">{game.genre}</span>
        </div>
        {specimen ? <p className="kicker">How a locked drop looks</p> : null}
        <h3 className="font-serif text-3xl font-semibold leading-none">{game.title}</h3>
        <p className="text-sm leading-relaxed text-ink-soft">{game.tagline}</p>
        <p className="mt-auto text-xs font-medium uppercase tracking-wide">
          Week {String(game.weekNumber).padStart(2, "0")} · {formatLongDate(game.releaseDate)}
        </p>
      </div>
    </article>
  );
}

export function GameCard({ game }: { game: GameCardData }) {
  if (!isPlayable(game)) return <LockedGameCard game={game} />;
  return (
    <Link
      href={`/games/${game.slug}`}
      className="ink-card group flex h-full flex-col overflow-hidden"
    >
      <div className="border-b-2 border-ink" style={{ background: game.accentColor }}>
        <div className="aspect-[16/9]">
          <GameThumb slug={game.slug} />
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex flex-wrap gap-2">
          <span className="pill pill-fill">{statusLabel(game.status)}</span>
          <span className="pill">Playable</span>
          <span className="pill">{game.genre}</span>
        </div>
        <h3 className="font-serif text-3xl font-semibold leading-none group-hover:underline">
          {game.title}
        </h3>
        <p className="text-sm leading-relaxed text-ink-soft">{game.tagline}</p>
        <p className="mt-auto text-xs font-medium uppercase tracking-wide">
          Week {String(game.weekNumber).padStart(2, "0")} · {formatLongDate(game.releaseDate)}
        </p>
      </div>
    </Link>
  );
}
