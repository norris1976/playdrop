export function SponsorSlot() {
  return (
    <aside className="ink-card flex h-full flex-col p-5 sm:p-6" aria-label="Weekly drop partner">
      <p className="kicker">Weekly drop partner</p>
      <h2 className="mt-2 font-serif text-3xl font-semibold leading-tight">This Friday is unclaimed.</h2>
      <p className="mt-3 text-sm leading-relaxed text-ink-soft">
        One partner. One quiet card beside the game. No banners, no popups, no interstitials.
      </p>
      <a
        className="btn btn-ghost mt-6 w-fit"
        href="mailto:norris1976@gmail.com?subject=Sponsor%20a%20PLAYDROP%20weekly%20drop"
      >
        Sponsor a weekly drop →
      </a>
    </aside>
  );
}
