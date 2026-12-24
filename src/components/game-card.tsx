import Link from "next/link";
import type { GameCardData } from "@/data/games";
import { effectiveStatus, isPlayable, resolveTheme } from "@/data/games";
import { DailyStamp } from "@/components/daily-stamp";
import { PlayStateBadge } from "@/components/play-state-badge";
import { GameThumb } from "@/components/thumbs";

function GenreIcon({ genre }: { genre: string }) {
  const kind = genre.toLowerCase();
  if (kind.includes("stone")) {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
        <circle cx="7" cy="16" r="3" fill="#1B1530" />
        <path d="M10 15c3.5-5 7-5 11 0" fill="none" stroke="#148C8C" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind.includes("shape")) {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
        <polygon points="3,17 8,6 13,9 17,4 21,14 12,19" fill="#FF5A36" stroke="#1B1530" strokeWidth="1.6" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path d="M5 18 L12 7 L16 11" fill="#FFD166" stroke="#1B1530" strokeWidth="1.6" />
      <rect x="4" y="14" width="3.5" height="6" fill="#FFFDF6" stroke="#1B1530" />
    </svg>
  );
}

function stickerFor(status: GameCardData["status"]) {
  if (status === "featured") return { label: "Game of the Week", className: "bg-lemon -rotate-3" };
  if (status === "launch-unlocked") return { label: "Launch Collection", className: "bg-mint rotate-2" };
  return { label: "Archived", className: "bg-paper -rotate-2" };
}

export function LockedGameCard({
  game,
  specimen = false,
}: {
  game: GameCardData;
  specimen?: boolean;
}) {
  const theme = resolveTheme(game);
  return (
    <article className="arcade-card flex h-full min-h-[420px] flex-col overflow-hidden" aria-label={`${game.title}, archived and locked`}>
      <div className="relative h-[56%] min-h-[190px] grayscale" style={{ background: theme.paper }}>
        <GameThumb slug={game.slug} />
        <div className="absolute inset-0 grid place-items-center bg-ink/25">
          <span className="rounded-2xl border-[3px] border-ink bg-paper px-4 py-2 font-serif text-2xl">Locked</span>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2 border-t-[6px] border-ink-soft p-4">
        {specimen ? <p className="kicker">After the week</p> : null}
        <h3 className="font-serif text-3xl leading-none">{game.title}</h3>
        <p className="line-clamp-2 text-sm font-extrabold text-ink-soft">{game.tagline}</p>
        <p className="mt-auto font-mono text-[0.68rem] font-bold">
          WEEK {String(game.weekNumber).padStart(2, "0")}
        </p>
      </div>
    </article>
  );
}

export function GameCard({ game }: { game: GameCardData }) {
  if (!isPlayable(game)) return <LockedGameCard game={game} />;
  const theme = resolveTheme(game);
  const sticker = stickerFor(effectiveStatus(game));
  const week = String(game.weekNumber).padStart(2, "0");
  const art =
    game.slug === "night-signal" ? theme.sky : game.slug === "one-cut" ? theme.paper : theme.sunset;
  return (
    <Link
      href={`/games/${game.slug}`}
      className="arcade-card grid h-[28rem] grid-rows-[56%_44%] overflow-hidden"
      aria-label={`${game.title}. ${game.tagline}`}
    >
      <div className="relative min-h-0" style={{ background: art }}>
        <GameThumb slug={game.slug} />
        <span className={`sticker absolute left-3 top-3 ${sticker.className}`}>{sticker.label}</span>
        <span className="absolute bottom-3 left-3 max-w-[calc(100%-4.75rem)]">
          <PlayStateBadge slug={game.slug} />
        </span>
        <span className="play-puck play-puck-sm absolute bottom-3 right-3" aria-hidden="true">
          ▶
        </span>
      </div>
      <div className="flex min-h-0 flex-col gap-2 border-t-[6px] px-4 py-3" style={{ borderTopColor: theme.accent }}>
        <h3 className="font-serif text-3xl leading-none">{game.title}</h3>
        <span className="pill w-fit gap-1.5">
          <GenreIcon genre={game.genre} />
          {game.genre}
        </span>
        <p className="line-clamp-2 text-sm font-extrabold text-ink-soft">{game.tagline}</p>
        <p className="mt-auto flex items-center gap-2 font-mono text-[0.68rem] font-bold">
          WEEK {week}
          <span aria-hidden="true">·</span>
          <DailyStamp />
        </p>
      </div>
    </Link>
  );
}
