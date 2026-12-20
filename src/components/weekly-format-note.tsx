export function WeeklyFormatNote() {
  return (
    <aside className="ink-card p-5 sm:p-6">
      <p className="kicker">The weekly drop</p>
      <div className="mt-3 space-y-3 text-sm leading-relaxed text-ink-soft sm:text-base">
        <p>
          Every Friday, PLAYDROP publishes one tiny game. That week it is free to play as the
          Game of the Week. When the next Friday arrives, the previous game usually stays in the
          archive — you can still read it, and the canvas locks.
        </p>
        <p>
          The Launch Collection is the exception. SKIM, ONE CUT, and NIGHT SIGNAL stay unlocked
          for good.
        </p>
        <p>
          One line in the registry, <code className="bg-ink/5 px-1">ALL_GAMES_FREE</code>, opens
          every later drop again.
        </p>
      </div>
    </aside>
  );
}
