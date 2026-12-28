"use client";

import { useEffect, useRef, useState } from "react";
import { publishCabinetMode } from "@/lib/cabinet-mode";
import { fitCanvas } from "@/lib/canvas";
import { DailyProgressStrip } from "@/components/daily-progress-strip";
import { ShareBar } from "@/components/share-bar";
import {
  type SkimHud,
  type SkimModel,
  createSkim,
  downloadPostcard,
  draw,
  onKeyDown,
  pointerCancel,
  pointerDown,
  pointerMove,
  pointerUp,
  replaceSkim,
  snapshot,
  tick,
} from "@/games/skim/engine";

export default function SkimGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const modelRef = useRef<SkimModel | null>(null);
  if (!modelRef.current) modelRef.current = createSkim("daily");
  const model = modelRef.current;
  const [hud, setHud] = useState<SkimHud>(() => snapshot(model));

  useEffect(() => {
    publishCabinetMode(hud.mode);
    return () => publishCabinetMode("daily");
  }, [hud.mode]);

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
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      onKeyDown(model, event);
      if (model.hudDirty) {
        model.hudDirty = false;
        setHud(snapshot(model));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKey);
    };
  }, [model]);

  function refresh() {
    model.hudDirty = false;
    setHud(snapshot(model));
  }

  const daily = hud.mode === "daily";

  return (
    <div className="relative h-full w-full select-none">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full touch-none select-none"
        style={{ touchAction: "none" }}
        role="application"
        aria-label="SKIM stone skipping. Drag anywhere to aim and release to throw. Tap as the stone hits the water for a boost. Arrow keys aim, space launches and taps, escape cancels."
        onContextMenu={(event) => event.preventDefault()}
        onPointerDown={(event) => {
          pointerDown(model, event.currentTarget, event.clientX, event.clientY, event.button);
          event.currentTarget.setPointerCapture(event.pointerId);
          refresh();
        }}
        onPointerMove={(event) => pointerMove(model, event.currentTarget, event.clientX, event.clientY)}
        onPointerUp={() => {
          pointerUp(model);
          refresh();
        }}
        onPointerCancel={() => {
          pointerCancel(model);
          refresh();
        }}
      />
      <div className="pointer-events-none absolute inset-0">
        <div className="pointer-events-auto flex flex-nowrap items-center justify-between gap-1.5 px-2.5 pt-2">
          <div className="flex shrink-0 overflow-hidden rounded-full border-2 border-ink bg-paper text-xs font-extrabold leading-none shadow-[0_2px_0_#1B1530]">
            <button
              type="button"
              className={`touch-manipulation px-2.5 py-1 ${daily ? "bg-ink text-butter" : ""}`}
              aria-pressed={daily}
              onClick={() => {
                replaceSkim(model, "daily");
                refresh();
              }}
            >
              Daily
            </button>
            <button
              type="button"
              className={`touch-manipulation px-2.5 py-1 ${hud.mode === "practice" ? "bg-ink text-butter" : ""}`}
              aria-pressed={hud.mode === "practice"}
              onClick={() => {
                replaceSkim(model, "practice");
                refresh();
              }}
            >
              Practice
            </button>
          </div>
          {daily ? (
            <div
              className="flex shrink-0 items-center gap-1 rounded-full border-2 border-ink bg-paper px-1.5 py-1 shadow-[0_2px_0_#1B1530]"
              aria-label={hud.stoneAria}
            >
              {[0, 1, 2].map((index) => {
                const filled = index < hud.completed;
                const current = index === hud.completed && hud.phase !== "results" && hud.phase !== "settle";
                return (
                  <span
                    key={index}
                    className={`block h-2.5 w-2.5 rounded-full border-2 border-ink ${
                      filled ? "bg-mint" : current ? "bg-lemon" : "bg-butter"
                    }`}
                  />
                );
              })}
            </div>
          ) : (
            <button
              type="button"
              className="touch-manipulation shrink-0 rounded-full border-2 border-ink bg-paper px-2.5 py-1 text-xs font-extrabold leading-none shadow-[0_2px_0_#1B1530]"
              onClick={() => {
                replaceSkim(model, "practice");
                refresh();
              }}
            >
              New lake
            </button>
          )}
          <div className="flex shrink-0 items-center gap-1">
            <p
              className="rounded-full border-2 border-ink bg-paper px-1.5 py-1 font-mono text-[11px] font-bold leading-none whitespace-nowrap shadow-[0_2px_0_#1B1530]"
              aria-label={hud.windAria}
            >
              {hud.windLabel}
            </p>
            <p
              className="rounded-full border-2 border-ink bg-lemon px-1.5 py-1 font-mono text-xs font-bold leading-none whitespace-nowrap tabular-nums shadow-[0_2px_0_#1B1530]"
              aria-label={hud.scoreAria}
            >
              {hud.scoreLabel}
            </p>
          </div>
        </div>
        {hud.phase === "results" ? (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-2">
            <div className="results-card pointer-events-auto max-h-full w-[min(94%,420px)] overflow-y-auto p-3 text-center sm:p-4">
              <p className="kicker">Daily lake</p>
              <h2 className="mt-1 font-serif text-3xl leading-none sm:text-4xl">{hud.rank}</h2>
              <p className="mt-2 text-sm font-bold text-ink-soft">{hud.blurb}</p>
              <p className="mt-2 font-mono text-sm font-bold">{hud.totalLabel}</p>
              <p className="mt-1 font-mono text-xs">{hud.bestLabel}</p>
              <ul className="mt-3 space-y-1 overflow-x-auto text-left font-mono text-[11px] leading-snug sm:text-xs">
                {hud.lines.map((line, index) => (
                  <li key={`${index}-${line}`} className="whitespace-nowrap">
                    {line}
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <ShareBar text={hud.share} onDownload={() => downloadPostcard(model)} />
                <button
                  type="button"
                  className="btn btn-tiny"
                  onClick={() => {
                    replaceSkim(model, "daily");
                    refresh();
                  }}
                >
                  Replay daily
                </button>
              </div>
              {daily ? <DailyProgressStrip currentSlug="skim" /> : null}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
