const steps = [
  {
    title: "Pick a game",
    body: "Tap a cabinet in today's lineup.",
    icon: (
      <svg viewBox="0 0 48 48" className="h-10 w-10" aria-hidden="true">
        <rect x="6" y="10" width="36" height="28" rx="8" fill="#FFD23F" stroke="#1B1530" strokeWidth="3" />
        <path d="M20 18 l12 6 l-12 6 z" fill="#FF4D8D" stroke="#1B1530" strokeWidth="2" />
      </svg>
    ),
  },
  {
    title: "Play today's puzzle",
    body: "Same UTC seed for everyone.",
    icon: (
      <svg viewBox="0 0 48 48" className="h-10 w-10" aria-hidden="true">
        <circle cx="24" cy="24" r="14" fill="#4CC9F0" stroke="#1B1530" strokeWidth="3" />
        <path d="M24 14 v10 l7 4" fill="none" stroke="#1B1530" strokeWidth="3" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: "Share your score",
    body: "Send a spoiler-free line.",
    icon: (
      <svg viewBox="0 0 48 48" className="h-10 w-10" aria-hidden="true">
        <rect x="8" y="14" width="24" height="18" rx="4" fill="#3DDC97" stroke="#1B1530" strokeWidth="3" />
        <path d="M28 22 h12 m-6 -6 l6 6 l-6 6" fill="none" stroke="#1B1530" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
];

export function HowItWorks() {
  return (
    <section className="border-y-[3px] border-ink bg-butter-2" aria-labelledby="how-heading">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h2 id="how-heading" className="font-serif text-3xl tracking-wide sm:text-4xl">
          HOW PLAYDROP WORKS
        </h2>
        <ol className="mt-4 grid gap-3 sm:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="flex items-center gap-3 rounded-[20px] border-[3px] border-ink bg-paper p-3 shadow-[0_6px_0_var(--color-ink)]">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border-[3px] border-ink bg-butter">
                {step.icon}
              </span>
              <span>
                <span className="font-mono text-[0.65rem] font-bold">0{index + 1}</span>
                <span className="block font-serif text-lg leading-none">{step.title}</span>
                <span className="mt-1 block text-sm font-bold text-ink-soft">{step.body}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
