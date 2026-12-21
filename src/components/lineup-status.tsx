"use client";

import { useEffect, useState } from "react";
import { noteDailyPlay, readStreak, todayPlayedCount } from "@/lib/progress";

export function LineupStatus() {
  const [played, setPlayed] = useState<number | null>(null);
  const [total, setTotal] = useState(3);
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    const count = todayPlayedCount();
    if (count.played > 0) noteDailyPlay();
    setPlayed(count.played);
    setTotal(count.total);
    setStreak(readStreak());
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
