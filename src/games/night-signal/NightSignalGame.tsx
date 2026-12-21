"use client";

import { useEffect, useRef, useState } from "react";
import { PlayNextLink } from "@/components/play-next-link";
import { ShareBar } from "@/components/share-bar";
import { fitCanvas } from "@/lib/canvas";
import {
  type SignalHud,
  type SignalModel,
  createSignal,
  draw,
  nextHarbour,
  pointerAt,
  replaceSignal,
  resetHarbour,
  rotate,
  snapshot,
  tick,
} from "@/games/night-signal/engine";

export default function NightSignalGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const modelRef = useRef<SignalModel | null>(null);
  if (!modelRef.current) modelRef.current = createSignal("daily");
  const model = modelRef.current;
  const [hud, setHud] = useState<SignalHud>(() => snapshot(model));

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

  return (
    <div className="relative h-full w-full">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full touch-none"
        role="application"
        aria-label="NIGHT SIGNAL. Tap a lighthouse or mirror buoy to rotate its beam. Light every boat and miss every reef."
        onContextMenu={(event) => event.preventDefault()}
        onPointerDown={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          pointerAt(model, event.clientX - rect.left, event.clientY - rect.top);
          refresh();
        }}
      />
      <div className="pointer-events-none absolute inset-0">
        <div className="pointer-events-auto absolute inset-x-2 top-2 z-10 flex flex-wrap items-center justify-center gap-2">
          <div className="mode-switch text-sm">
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
          <p className="chip font-mono text-xs">
            {hud.name} · {hud.progress}
          </p>
          <p className="chip bg-lemon font-mono text-xs" aria-live="polite">
            {hud.moves} moves · par {hud.par} · {hud.boats}
            {hud.stars ? ` · ${hud.stars}` : ""}
          </p>
        </div>
        <div className="pointer-events-auto absolute inset-x-2 bottom-2 z-10 flex flex-col items-center gap-2">
          {hud.message ? (
            <p className="rounded-full border-[3px] border-ink bg-paper px-3 py-1 text-sm font-extrabold text-[#C9256A]" role="status">
              {hud.message}
            </p>
          ) : null}
          <div className="flex max-w-full flex-wrap items-center justify-center gap-2">
            {hud.labels.map((label, index) => (
              <button
                key={`${label}-${index}`}
                type="button"
                className="btn btn-tiny btn-ghost"
                onClick={() => {
                  rotate(model, index);
                  refresh();
                }}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              className="btn btn-tiny btn-ghost"
              onClick={() => {
                resetHarbour(model);
                refresh();
              }}
            >
              Reset
            </button>
            {hud.solved && hud.mode === "daily" && !hud.showSummary ? (
              <button
                type="button"
                className="btn btn-tiny"
                onClick={() => {
                  nextHarbour(model);
                  refresh();
                }}
              >
                {hud.isLast ? "Night’s signal" : "Next harbour"}
              </button>
            ) : null}
            {hud.mode === "practice" ? (
              <button
                type="button"
                className="btn btn-tiny btn-ghost"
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
          <div className="results-card pointer-events-auto absolute left-1/2 top-1/2 z-20 max-h-[min(78%,560px)] w-[min(92%,440px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto p-5 text-center">
            <p className="kicker">The night log</p>
            <h2 className="mt-2 font-serif text-4xl">{hud.rank}</h2>
            <p className="mt-2 text-sm font-bold text-ink-soft">{hud.blurbRank}</p>
            <p className="mt-3 font-mono text-xs">{hud.totalLabel}</p>
            <pre className="mt-4 whitespace-pre-wrap text-left font-mono text-xs leading-relaxed">{hud.share}</pre>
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
              <PlayNextLink slug="night-signal" />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
