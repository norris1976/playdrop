"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import type { GameEntry } from "@/data/games";
import { isDarkHex, stageColor } from "@/data/games";
import { sfx } from "@/lib/audio";
import { subscribeCabinetMode, type CabinetMode } from "@/lib/cabinet-mode";
import { cabinetHeaderLabel } from "@/lib/copy";
import { dailyIndex } from "@/lib/daily";
import { SITE_URL } from "@/lib/site";

function SoundIcon({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
      <path d="M4 9.2h3.1L12 4.8v14.4l-4.9-4.4H4z" fill="currentColor" />
      {muted ? (
        <path
          d="M15.6 9.2 20.4 14.8M20.4 9.2 15.6 14.8"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M15.2 8.6a4.6 4.6 0 0 1 0 6.8M17.6 6.2a8 8 0 0 1 0 11.6"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

export function GameChrome({ game }: { game: GameEntry }) {
  const [muted, setMuted] = useState(false);
  const [help, setHelp] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [day, setDay] = useState<number | null>(null);
  const [mode, setMode] = useState<CabinetMode>("daily");
  const titleId = useId();
  const bar = stageColor(game);
  const dark = isDarkHex(bar);

  useEffect(() => {
    setMuted(sfx.isMuted());
    setDay(dailyIndex());
    return subscribeCabinetMode(setMode);
  }, []);

  useEffect(() => {
    if (!help) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setHelp(false);
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [help]);

  async function share() {
    const url = `${SITE_URL}/games/${game.slug}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${game.title} · PLAYDROP`, url });
        return;
      }
    } catch {
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setNote("Copied");
    } catch {
      setNote("Copy blocked");
    }
    window.setTimeout(() => setNote(null), 1600);
  }

  return (
    <>
      <header
        className="flex shrink-0 items-center gap-1 border-b-[3px] border-ink px-2"
        style={{
          background: bar,
          color: dark ? "var(--color-butter)" : "var(--color-ink)",
          paddingTop: "max(0px, env(safe-area-inset-top))",
          minHeight: "calc(52px + env(safe-area-inset-top))",
        }}
      >
        <Link href="/" className="icon-btn" aria-label="Back to the hub">
          ←
        </Link>
        <div className="min-w-0 flex-1 text-center">
          <p className="truncate font-serif text-lg leading-none sm:text-xl">{game.title}</p>
          <p className="font-mono text-[0.65rem] font-bold" style={{ color: dark ? "var(--color-lemon)" : "var(--color-ink-soft)" }}>
            {cabinetHeaderLabel(mode, day)}
          </p>
        </div>
        <button
          type="button"
          className="icon-btn"
          aria-pressed={muted}
          aria-label={muted ? "Unmute sound" : "Mute sound"}
          onClick={() => {
            const next = !sfx.isMuted();
            sfx.setMuted(next);
            setMuted(next);
          }}
        >
          <SoundIcon muted={muted} />
        </button>
        <button type="button" className="icon-btn" aria-label={`How to play ${game.title}`} onClick={() => setHelp(true)}>
          ?
        </button>
        <button type="button" className="icon-btn" aria-label={`Share ${game.title}`} onClick={() => void share()}>
          ↗
        </button>
      </header>
      <p className="sr-only" role="status">
        {note}
      </p>
      {note ? (
        <p className="pointer-events-none fixed right-3 top-16 z-50 rounded-full border-[3px] border-ink bg-lemon px-3 py-2 font-mono text-xs font-bold">
          {note}
        </p>
      ) : null}
      {help ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/55 sm:items-center sm:p-6" onClick={() => setHelp(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="max-h-[85dvh] w-full overflow-y-auto rounded-t-[24px] border-[3px] border-ink bg-paper p-5 text-ink shadow-[0_-6px_0_var(--color-ink)] sm:max-w-lg sm:rounded-[24px] sm:shadow-[0_8px_0_var(--color-ink)]"
            style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="kicker">How to play</p>
                <h2 id={titleId} className="mt-1 font-serif text-3xl leading-none">
                  {game.title}
                </h2>
              </div>
              <button type="button" className="icon-btn" onClick={() => setHelp(false)} aria-label="Close help">
                ×
              </button>
            </div>
            <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm font-bold leading-relaxed">
              {game.howToPlay.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <h3 className="mt-5 font-serif text-xl">Controls</h3>
            <dl className="mt-2 overflow-hidden rounded-2xl border-[3px] border-ink">
              {game.controls.map((control) => (
                <div key={control.label} className="grid gap-1 border-b-[3px] border-ink px-3 py-2 last:border-b-0 sm:grid-cols-[8rem_1fr]">
                  <dt className="font-extrabold">{control.label}</dt>
                  <dd className="text-sm font-bold text-ink-soft">{control.detail}</dd>
                </div>
              ))}
            </dl>
            <a href="#how-to-play" className="mt-4 inline-flex font-extrabold underline" onClick={() => setHelp(false)}>
              Read the full rules
            </a>
          </div>
        </div>
      ) : null}
    </>
  );
}
