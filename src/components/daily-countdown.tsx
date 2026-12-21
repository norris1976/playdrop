"use client";

import { useEffect, useState } from "react";
import { formatDayHour, formatHms, msUntilNextFridayUtc, msUntilNextUtcMidnight } from "@/lib/clock";

export function DailyCountdown() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  const puzzle = now === null ? "--:--:--" : formatHms(msUntilNextUtcMidnight(now));
  const drop = now === null ? "--d --h" : formatDayHour(msUntilNextFridayUtc(now));

  return (
    <div className="mt-3 grid gap-2 sm:grid-cols-2" aria-live="off">
      <p className="flex min-h-11 items-center justify-center rounded-2xl border-[3px] border-ink bg-paper px-2 text-center font-mono text-[0.68rem] leading-tight shadow-[0_4px_0_var(--color-ink)] sm:text-xs">
        NEW PUZZLE IN {puzzle}
      </p>
      <p className="flex min-h-11 items-center justify-center rounded-2xl border-[3px] border-ink bg-lemon px-2 text-center font-mono text-[0.68rem] leading-tight shadow-[0_4px_0_var(--color-ink)] sm:text-xs">
        NEXT DROP · FRI IN {drop}
      </p>
    </div>
  );
}
