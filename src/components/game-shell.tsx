import type { GameEntry } from "@/data/games";
import Link from "next/link";

const backdrops: Record<string, string> = {
  skim: "#F6C7A1",
  "one-cut": "#FAF6EE",
  "night-signal": "#0B1724",
};

export function GameShell({
  game,
  children,
}: {
  game: GameEntry;
  children: React.ReactNode;
}) {
  const dark = game.slug === "night-signal";
  return (
    <section
      className={`${dark ? "tone-night" : ""} relative h-[100dvh] overflow-hidden`}
      style={{ background: backdrops[game.slug] ?? "#FBF8F3" }}
    >
      <div className="absolute inset-0">{children}</div>
      <Link href="/" className={`absolute left-3 top-3 z-30 ${dark ? "hub-link-dark" : "hub-link"}`}>
        ← Hub
      </Link>
      <a
        href="#how-to-play"
        className={`absolute right-3 top-3 z-30 ${dark ? "hub-link-dark" : "hub-link"}`}
      >
        Rules
      </a>
    </section>
  );
}

export function LockedStage({ game }: { game: GameEntry }) {
  return (
    <div className="grid h-full place-items-center px-6">
      <div className="ink-card max-w-md bg-paper p-6 text-center">
        <p className="kicker">Archived</p>
        <h1 className="mt-2 font-serif text-4xl font-semibold">{game.title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">
          This drop is listed, and the canvas is locked. It opens during its week, or whenever{" "}
          <code className="bg-ink/5 px-1">playable</code> is turned back on.
        </p>
        <Link href="/archive" className="btn mt-5">
          Back to the archive
        </Link>
      </div>
    </div>
  );
}
