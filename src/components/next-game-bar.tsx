import Link from "next/link";
import { otherPlayableGames } from "@/data/games";
import { GameThumb } from "@/components/thumbs";

export function NextGameBar({ slug }: { slug: string }) {
  const games = otherPlayableGames(slug);
  if (games.length === 0) return null;
  return (
    <nav
      aria-label="Up next"
      className="flex shrink-0 items-center gap-2 border-t-[3px] border-ink bg-butter px-3 pt-2"
      style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
    >
      <p className="hidden shrink-0 font-mono text-[0.62rem] font-bold sm:block">UP NEXT</p>
      <div className="relative min-w-0 flex-1">
        <div className="flex min-h-12 items-center gap-1.5 overflow-x-auto snap-x snap-mandatory scroll-px-3 [scrollbar-width:none] sm:gap-2 [&::-webkit-scrollbar]:hidden">
          {games.map((game) => (
            <Link
              key={game.slug}
              href={`/games/${game.slug}`}
              className="flex h-11 shrink-0 snap-start items-center gap-1 rounded-2xl border-[3px] border-ink bg-paper py-1 pl-1 pr-1.5 shadow-[0_4px_0_var(--color-ink)] sm:h-12 sm:gap-2 sm:pr-3"
            >
              <span className="h-8 w-8 overflow-hidden rounded-xl border-2 border-ink sm:h-9 sm:w-14">
                <GameThumb slug={game.slug} />
              </span>
              <span className="max-w-[4.6rem] truncate font-serif text-[11px] leading-none sm:max-w-none sm:text-sm">{game.title}</span>
              <span className="hidden h-7 w-7 place-items-center rounded-full bg-drop text-xs text-white sm:grid" aria-hidden="true">
                ▶
              </span>
            </Link>
          ))}
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-butter to-transparent sm:hidden"
        />
      </div>
    </nav>
  );
}
