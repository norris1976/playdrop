"use client";

import { useState } from "react";
import type { GameCardData, GameEntry, GameStatus } from "@/data/games";
import { effectiveStatus } from "@/data/games";
import { GameCard, LockedGameCard } from "@/components/game-card";

const filters: { id: "all" | GameStatus; label: string }[] = [
  { id: "all", label: "All" },
  { id: "featured", label: "Game of the Week" },
  { id: "launch-unlocked", label: "Launch Collection" },
  { id: "archived-locked", label: "Archived" },
];

export function ArchiveBrowser({
  games,
  lockedExample,
}: {
  games: GameEntry[];
  lockedExample: GameCardData;
}) {
  const [filter, setFilter] = useState<(typeof filters)[number]["id"]>("all");
  const visible = games.filter((game) => filter === "all" || effectiveStatus(game) === filter);
  const showLocked = filter === "all" || filter === "archived-locked";

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter drops">
        {filters.map((item) => {
          const selected = filter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={selected}
              className={selected ? "btn btn-tiny" : "btn btn-tiny btn-ghost"}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      <div className="mt-6 grid gap-8 md:grid-cols-2 xl:grid-cols-3">
        {visible.map((game) => (
          <GameCard key={game.slug} game={game} />
        ))}
      </div>
      {visible.length === 0 && !showLocked ? (
        <p className="mt-6 text-sm font-extrabold text-ink-soft">Nothing in this tray yet.</p>
      ) : null}
      {showLocked ? (
        <div className="mt-10">
          <h2 className="font-serif text-3xl">After the week ends</h2>
          <p className="mt-2 max-w-2xl text-sm font-bold leading-relaxed text-ink-soft">
            A normal drop stays listed here and the cabinet locks. SKIM, ONE CUT, and NIGHT SIGNAL are the Launch
            Collection, so they stay open.
          </p>
          <div className="mt-5 max-w-md">
            <LockedGameCard game={lockedExample} specimen />
          </div>
        </div>
      ) : null}
    </div>
  );
}
