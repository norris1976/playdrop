import type { GameEntry } from "@/data/games";
import { stageColor } from "@/data/games";
import Link from "next/link";
import { GameChrome } from "@/components/game-chrome";
import { NextGameBar } from "@/components/next-game-bar";

export function GameShell({
  game,
  children,
}: {
  game: GameEntry;
  children: React.ReactNode;
}) {
  return (
    <section className="flex h-[100dvh] flex-col" style={{ background: stageColor(game) }}>
      <GameChrome game={game} />
      <div className="relative min-h-0 flex-1 overflow-hidden">{children}</div>
      <NextGameBar slug={game.slug} />
    </section>
  );
}

export function LockedStage({ game }: { game: GameEntry }) {
  return (
    <div className="grid h-full place-items-center px-6">
      <div className="results-card max-w-md p-6 text-center">
        <p className="kicker">Archived</p>
        <h1 className="mt-2 font-serif text-4xl">{game.title}</h1>
        <p className="mt-3 text-sm font-bold leading-relaxed text-ink-soft">
          This cabinet is locked. The rules are still below, and it opens again when its week comes around.
        </p>
        <Link href="/archive" className="btn mt-5">
          Back to the archive
        </Link>
      </div>
    </div>
  );
}
