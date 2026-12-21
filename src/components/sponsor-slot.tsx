const bulbs = Array.from({ length: 12 }, (_, index) => index);

export function SponsorSlot() {
  return (
    <aside className="relative flex h-full flex-col overflow-hidden rounded-[24px] border-[3px] border-ink bg-ink text-butter shadow-[0_8px_0_var(--color-grape)]" aria-label="Weekly drop partner">
      <div className="flex items-center justify-between gap-1 bg-grape px-3 py-2">
        {bulbs.map((bulb) => (
          <span key={bulb} className="bulb" style={{ animationDelay: `${bulb * 0.12}s` }} />
        ))}
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <p className="kicker text-lemon">Weekly drop partner</p>
        <h2 className="mt-2 font-serif text-3xl leading-none text-butter sm:text-4xl">This Friday is unclaimed.</h2>
        <p className="mt-3 text-sm font-bold leading-relaxed text-butter">
          Your brand here, next to Friday&apos;s game. One partner a week — no banners, no pop-ups.
        </p>
        <a
          className="btn btn-lemon mt-6 w-fit"
          href="mailto:norris1976@gmail.com?subject=Sponsor%20a%20PLAYDROP%20weekly%20drop"
        >
          SPONSOR A DROP →
        </a>
      </div>
    </aside>
  );
}
