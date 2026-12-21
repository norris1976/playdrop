"use client";

import { useEffect, useState } from "react";
import { readDailyBest } from "@/lib/progress";

export function PlayStateBadge({ slug }: { slug: string }) {
  const [score, setScore] = useState<number | null | undefined>(undefined);
  useEffect(() => {
    setScore(readDailyBest(slug));
  }, [slug]);
  if (score === undefined) return null;
  if (score === null) {
    return (
      <span className="sticker rotate-3 bg-grape" style={{ color: "#fff" }}>
        New today
      </span>
    );
  }
  return <span className="sticker -rotate-2 bg-mint">✓ Played · Best {score}</span>;
}
