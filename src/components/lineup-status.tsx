"use client";

import { useEffect, useState } from "react";
import { DAILY_SLUGS, noteDailyPlay, readDailyProgress } from "@/lib/progress";

export function LineupStatus() {
  const [played, setPlayed] = useState<number | null>(null);
  const [total, setTotal] = useState(DAILY_SLUGS.length);
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    const progress = readDailyProgress();
    if (progress.playedToday.length > 0) noteDailyPlay();
    const next = readDailyProgress();
    setPlayed(next.playedToday.length);
    setTotal(DAILY_SLUGS.length);
    setStreak(next.streak);
  }, []);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="sticker rotate-2 bg-lemon">
        {played === null ? "–" : played}/{total} played today
      </span>
      {streak > 0 ? <span className="sticker -rotate-2 bg-tangerine">🔥 {streak}-day streak</span> : null}
    </div>
  );
}
