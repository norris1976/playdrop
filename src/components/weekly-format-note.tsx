export function WeeklyFormatNote() {
  return (
    <aside className="rounded-[20px] border-[3px] border-ink bg-paper p-5 shadow-[0_6px_0_var(--color-ink)] sm:p-6">
      <p className="kicker">The weekly drop</p>
      <div className="mt-3 space-y-3 text-sm font-bold leading-relaxed text-ink-soft sm:text-base">
        <p>Every Friday, PLAYDROP opens one tiny game as the Game of the Week.</p>
        <p>When the next Friday arrives, a normal drop stays in the archive and the cabinet locks.</p>
        <p>The Launch Collection is the exception. SKIM, ONE CUT, and NIGHT SIGNAL stay open.</p>
      </div>
    </aside>
  );
}
