"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { DailyProgressStrip } from "@/components/daily-progress-strip";
import { PlayNextLink } from "@/components/play-next-link";
import { PostcardActions } from "@/components/postcard-actions";
import { ShareBar } from "@/components/share-bar";
import { fitCanvas } from "@/lib/canvas";
import { dailyIndex, utcDateKey } from "@/lib/daily";
import { type PostcardSpec, canonicalPostcardHost } from "@/lib/postcard";
import { publishCabinetMode } from "@/lib/cabinet-mode";
import { readDailyProgress } from "@/lib/progress";
import {
  type SignalButton,
  type SignalHud,
  type SignalModel,
  createSignal,
  draw,
  nextHarbour,
  pointerAt,
  replaceSignal,
  resetHarbour,
  rotate,
  setChrome,
  showParHint,
  snapshot,
  tick,
} from "@/games/night-signal/engine";

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduced(media.matches);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);
  return reduced;
}

function LighthouseIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path d="M9.1 11.4h5.8l1.1 8.2H8L9.1 11.4Z" fill="#FFFDF8" stroke="#1B1530" strokeWidth="1.6" />
      <path d="M8.6 14.2h6.8M8.4 16.8h7.2" stroke="#E10600" strokeWidth="1.8" />
      <path d="M8.2 11.4h7.6L14.6 9H9.4L8.2 11.4Z" fill="#E10600" stroke="#1B1530" strokeWidth="1.4" />
      <circle cx="12" cy="7.7" r="1.45" fill="#FFE56A" stroke="#1B1530" strokeWidth="1.3" />
      <path d="M12 6.2 13.5 4.1h-3L12 6.2Z" fill="#E10600" stroke="#1B1530" strokeWidth="1.2" />
    </svg>
  );
}

function BoatIcon({ lit = false }: { lit?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        d="M4.6 15.2h14.8l-1.4 3.1a2.3 2.3 0 0 1-2.1 1.3H8.1a2.3 2.3 0 0 1-2.1-1.3L4.6 15.2Z"
        fill={lit ? "#FFE7B0" : "#F4E1BE"}
        stroke="#1B1530"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M12 15V7.4" stroke="#1B1530" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="12" cy="6.3" r="1.7" fill={lit ? "#FFE56A" : "#8D7B62"} stroke="#1B1530" strokeWidth="1.4" />
      {lit ? <circle cx="17" cy="7.2" r="2.15" fill="#3DDC97" stroke="#1B1530" strokeWidth="1.2" /> : null}
    </svg>
  );
}

function ReefIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        d="M12 3.4 14.2 6.8l3.6-.5-1.3 3.5 3.3 2.1-3.5 1.5.7 3.6-3.6-.8L12 20.4l-1.4-4.2-3.6.8.7-3.6-3.5-1.5 3.3-2.1L6.2 6.3l3.6.5L12 3.4Z"
        fill="#FF6B6B"
        stroke="#1B1530"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MirrorIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <circle cx="12" cy="12" r="7.1" fill="#F27B52" stroke="#1B1530" strokeWidth="1.7" />
      <circle cx="12" cy="12" r="4.5" fill="#FFF6E4" stroke="#1B1530" strokeWidth="1.4" />
      <path d="M8.3 15.5 15.7 8.5" stroke="#1B1530" strokeWidth="2.3" strokeLinecap="round" />
      <path d="M9.1 14.5 14.7 9.2" stroke="#FFFFFF" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}

function LampIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <rect x="5.2" y="8.2" width="13.6" height="10.4" rx="3" fill="#FFE7B0" stroke="#1B1530" strokeWidth="1.6" />
      <circle cx="12" cy="13.2" r="3" fill="#7B5CFF" stroke="#1B1530" strokeWidth="1.4" />
      <circle cx="12" cy="13.2" r="1.2" fill="#FFE56A" />
      <path d="M12 8.2V5.4" stroke="#1B1530" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function PieceIcon({ kind }: { kind: SignalButton["kind"] }) {
  if (kind === "mirror") return <MirrorIcon />;
  if (kind === "diagonal") return <LampIcon />;
  return <LighthouseIcon />;
}

function ObjectivePill({ hud }: { hud: SignalHud }) {
  if (hud.objective === "clear") {
    return (
      <p className="inline-flex items-center gap-1 rounded-full border-[3px] border-ink bg-[#3DDC97] px-3 py-1 text-[13px] font-extrabold leading-none text-ink shadow-[0_3px_0_#1B1530]">
        ✓ Harbour lit!
      </p>
    );
  }
  if (hud.objective === "reef") {
    return (
      <p className="inline-flex max-w-full items-center justify-center gap-1 rounded-full border-[3px] border-ink bg-[#FF6B6B] px-3 py-1 text-center text-[13px] font-extrabold leading-tight text-ink shadow-[0_3px_0_#1B1530]">
        <ReefIcon />
        Beam hitting a reef — tap lighthouse to turn
      </p>
    );
  }
  return (
    <p className="inline-flex max-w-full flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 rounded-full border-[3px] border-ink bg-paper px-2.5 py-1 text-[13px] font-extrabold leading-tight text-ink shadow-[0_3px_0_#1B1530]">
      <span className="inline-flex items-center gap-1">
        <BoatIcon />
        Light {hud.boatsLit}/{hud.boatsTotal} boats
      </span>
      <span aria-hidden="true">·</span>
      <span className="inline-flex items-center gap-1">
        <ReefIcon />
        Avoid reefs
      </span>
    </p>
  );
}

export default function NightSignalGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const modelRef = useRef<SignalModel | null>(null);
  if (!modelRef.current) modelRef.current = createSignal("daily");
  const model = modelRef.current;
  const [hud, setHud] = useState<SignalHud>(() => snapshot(model));
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    publishCabinetMode(hud.mode);
    return () => publishCabinetMode("daily");
  }, [hud.mode]);

  useLayoutEffect(() => {
    const measure = () => {
      const top = topRef.current?.offsetHeight ?? 0;
      const bottom = bottomRef.current?.offsetHeight ?? 0;
      setChrome(model, top + 8, bottom + 8);
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (topRef.current) observer.observe(topRef.current);
    if (bottomRef.current) observer.observe(bottomRef.current);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [model]);

  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.034, (now - last) / 1000);
      last = now;
      tick(model, dt);
      const canvas = canvasRef.current;
      if (canvas) {
        const fitted = fitCanvas(canvas);
        if (fitted) draw(model, fitted.ctx, fitted.w, fitted.h);
      }
      if (model.hudDirty) {
        model.hudDirty = false;
        setHud(snapshot(model));
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [model]);

  function refresh() {
    setHud(snapshot(model));
  }

  function hint() {
    showParHint(model);
    refresh();
  }

  const loud = hud.message === "REEF HIT!";

  function postcardSpec(): PostcardSpec {
    const dateKey = utcDateKey();
    const progress = readDailyProgress(dateKey);
    const shareLines = hud.share.split("\n");
    return {
      kicker: hud.mode === "daily" ? `Daily #${dailyIndex(dateKey)}` : "Practice harbour",
      title: "NIGHT SIGNAL",
      score: hud.totalLabel,
      detail: hud.blurbRank,
      visual: shareLines.slice(1, 2),
      streak: progress.streak,
      url: `${canonicalPostcardHost()}/games/night-signal`,
      filename: `playdrop-signal-${dateKey}.png`,
    };
  }

  return (
    <div className="relative h-full w-full bg-[#10283C]">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full touch-none"
        role="application"
        aria-label="NIGHT SIGNAL. Tap a lighthouse to turn its beam. Light every boat. Keep the beam off the reefs."
        onContextMenu={(event) => event.preventDefault()}
        onPointerDown={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          pointerAt(model, event.clientX - rect.left, event.clientY - rect.top);
          refresh();
        }}
      />
      <div className="pointer-events-none absolute inset-0">
        <div ref={topRef} className="flex select-none flex-col items-center gap-1 px-2 pt-1.5">
          <div className="mode-switch pointer-events-auto text-sm">
            <button
              type="button"
              className={hud.mode === "daily" ? "bg-ink text-butter" : ""}
              onClick={() => {
                replaceSignal(model, "daily");
                refresh();
              }}
            >
              Daily
            </button>
            <button
              type="button"
              className={hud.mode === "practice" ? "bg-ink text-butter" : ""}
              onClick={() => {
                replaceSignal(model, "practice");
                refresh();
              }}
            >
              Practice
            </button>
          </div>
          <div className="flex max-w-full flex-wrap items-center justify-center gap-1">
            <div className="pointer-events-none" aria-live="polite">
              <ObjectivePill hud={hud} />
            </div>
            <button
              type="button"
              className="pointer-events-auto rounded-full border-[3px] border-ink bg-lemon px-2 py-1 font-mono text-[11px] font-bold leading-none text-ink shadow-[0_3px_0_#1B1530]"
              onClick={hint}
            >
              {hud.harbour}
            </button>
            <button
              type="button"
              className="pointer-events-auto rounded-full border-[3px] border-ink bg-paper px-2 py-1 font-mono text-[11px] font-bold leading-none text-ink shadow-[0_3px_0_#1B1530]"
              onClick={hint}
            >
              {hud.moves} {hud.moves === 1 ? "move" : "moves"} · par {hud.par}
              {hud.stars ? ` · ${hud.stars}` : ""}
            </button>
          </div>
          <p className="sr-only">{hud.name}</p>
          {hud.parHint ? (
            <p className="rounded-full border-[3px] border-ink bg-butter px-2.5 py-1 text-[12px] font-extrabold leading-none text-ink shadow-[0_2px_0_#1B1530]">
              Par = fewest turns
            </p>
          ) : null}
          {hud.message ? (
            <p
              role="status"
              className={
                loud
                  ? "rounded-full border-[3px] border-ink bg-[#FF6B6B] px-3 py-1 font-serif text-base leading-none text-ink shadow-[0_3px_0_#1B1530]"
                  : "max-w-[min(100%,22rem)] rounded-2xl border-[3px] border-ink bg-[#FF6B6B] px-3 py-1.5 text-center text-[13px] font-extrabold leading-snug text-ink shadow-[0_3px_0_#1B1530]"
              }
            >
              {hud.message}
            </p>
          ) : null}
        </div>
        <div ref={bottomRef} className="absolute inset-x-0 bottom-0 flex select-none flex-col items-center gap-1 px-2 pb-1.5">
          <div className="flex max-w-full items-center gap-1.5 overflow-hidden rounded-full border-[3px] border-ink bg-paper px-2.5 py-1 text-[11px] font-extrabold leading-none text-ink shadow-[0_2px_0_#1B1530]">
            <span className="inline-flex items-center gap-1">
              <LighthouseIcon />
              Tap to turn
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <BoatIcon lit />
              Light all
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <ReefIcon />
              Avoid
            </span>
          </div>
          {hud.solved && hud.mode === "daily" && !hud.showSummary ? (
            <button
              type="button"
              className="pointer-events-auto btn btn-tiny"
              style={hud.pulseNext && !reduced ? { animation: "play-breathe 1.1s ease-in-out infinite" } : undefined}
              onClick={() => {
                nextHarbour(model);
                refresh();
              }}
            >
              {hud.isLast ? "Night’s signal" : "Next harbour"}
            </button>
          ) : null}
          <div className="signal-controls pointer-events-auto flex w-full max-w-full flex-wrap items-center justify-center gap-2">
            {hud.labels.map((label, index) => (
              <button
                key={`${label.kind}-${label.text}-${index}`}
                type="button"
                className="btn btn-tiny btn-ghost whitespace-nowrap px-2.5 py-1.5 text-xs sm:px-3.5 sm:text-sm"
                onClick={() => {
                  rotate(model, index);
                  refresh();
                }}
              >
                <PieceIcon kind={label.kind} />
                {`↻ ${label.text}`}
              </button>
            ))}
            <button
              type="button"
              className="btn btn-tiny btn-ghost whitespace-nowrap px-2.5 py-1.5 text-xs sm:px-3.5 sm:text-sm"
              onClick={() => {
                resetHarbour(model);
                refresh();
              }}
            >
              ↺ Reset
            </button>
            {hud.mode === "practice" ? (
              <button
                type="button"
                className="btn btn-tiny btn-ghost whitespace-nowrap px-2.5 py-1.5 text-xs sm:px-3.5 sm:text-sm"
                onClick={() => {
                  replaceSignal(model, "practice");
                  refresh();
                }}
              >
                New harbour
              </button>
            ) : null}
          </div>
        </div>
        {hud.showSummary ? (
          <div className="results-card pointer-events-auto absolute left-1/2 top-1/2 z-20 max-h-[min(86%,640px)] w-[min(92%,440px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto p-5 text-center">
            <p className="kicker">The night log</p>
            <h2 className="mt-2 font-serif text-4xl">{hud.rank}</h2>
            <p className="mt-2 text-sm font-bold text-ink-soft">{hud.blurbRank}</p>
            <p className="mt-3 font-mono text-xs">{hud.totalLabel}</p>
            <pre className="mt-4 whitespace-pre-wrap text-left font-mono text-xs leading-relaxed">{hud.share}</pre>
            <div className="mt-3 flex justify-center">
              <PostcardActions spec={postcardSpec()} shareText={hud.share} />
            </div>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <ShareBar text={hud.share} />
              <button
                type="button"
                className="btn btn-tiny"
                onClick={() => {
                  replaceSignal(model, hud.mode);
                  refresh();
                }}
              >
                {hud.mode === "daily" ? "Replay night" : "New harbour"}
              </button>
              {hud.mode === "practice" ? <PlayNextLink slug="night-signal" /> : null}
            </div>
            {hud.mode === "daily" ? <DailyProgressStrip currentSlug="night-signal" /> : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
