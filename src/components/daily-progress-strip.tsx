"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  DAILY_SLUGS,
  DAILY_TITLES,
  type DailyProgress,
  type DailySlug,
  playNextTarget,
  readDailyProgress,
  streakLabel,
} from "@/lib/progress";

export function DailyProgressStrip({ currentSlug }: { currentSlug: DailySlug }) {
  const [progress, setProgress] = useState<DailyProgress | null>(null);

  useEffect(() => {
    setProgress(readDailyProgress());
  }, [currentSlug]);

  const streak = progress?.streak ?? 0;
  const played = progress?.playedToday ?? [];
  const next = playNextTarget(played, currentSlug);
  const playedCount = played.length;

  return (
    <div className="mt-3 rounded-2xl border-2 border-ink bg-butter px-2.5 py-2 text-left shadow-[0_3px_0_#1B1530]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="inline-flex items-center rounded-full border-2 border-ink bg-tangerine px-2 py-1 font-mono text-[11px] font-bold leading-none">
          🔥 {streakLabel(Math.max(1, streak))}
        </p>
        <p className="font-mono text-[11px] font-bold leading-none">
          {playedCount}/{DAILY_SLUGS.length} played today
        </p>
      </div>
      <div className="mt-2 flex items-center justify-between gap-1.5">
        <div className="flex shrink-0 items-center gap-1" aria-label={`${playedCount} of ${DAILY_SLUGS.length} daily games played`}>
          {DAILY_SLUGS.map((slug) => {
            const done = played.includes(slug);
            return (
              <span
                key={slug}
                title={DAILY_TITLES[slug]}
                className={`grid h-6 min-w-6 place-items-center rounded-full border-2 border-ink px-1.5 font-mono text-[10px] font-bold leading-none ${
                  done ? "bg-mint" : "bg-paper"
                }`}
              >
                {done ? "✓" : DAILY_TITLES[slug].slice(0, 1)}
              </span>
            );
          })}
        </div>
        {next.kind === "done" ? (
          <Link href={next.href} className="btn btn-tiny btn-lemon shrink-0 whitespace-nowrap px-2 text-[0.78rem]">
            All done → Archive
          </Link>
        ) : (
          <Link href={next.href} className="btn btn-tiny btn-lemon shrink-0 whitespace-nowrap px-2 text-[0.78rem]">
            Next → {next.title}
          </Link>
        )}
      </div>
    </div>
  );
}
