"use client";

import { useEffect, useRef, useState } from "react";
import { fitCanvas } from "@/lib/canvas";
import { PlayNextLink } from "@/components/play-next-link";
import { ShareBar } from "@/components/share-bar";
import {
  type SkimHud,
  type SkimModel,
  createSkim,
  downloadPostcard,
  draw,
  onKeyDown,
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
    setHud(snapshot(model));
  }

  return (
    <div className="relative h-full w-full">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full touch-none"
        role="application"
        aria-label="SKIM stone skipping. Drag from the stone to throw. Arrow keys aim and space throws."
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
          pointerUp(model);
          refresh();
        }}
      />
      <div className="pointer-events-none absolute inset-0">
        <div className="pointer-events-auto absolute inset-x-2 top-2 z-10 flex flex-col items-center gap-2">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <div className="mode-switch text-sm">
              <button
                type="button"
                className={hud.mode === "daily" ? "bg-ink text-butter" : ""}
                onClick={() => {
                  replaceSkim(model, "daily");
                  refresh();
                }}
              >
                Daily
              </button>
              <button
                type="button"
                className={hud.mode === "practice" ? "bg-ink text-butter" : ""}
                onClick={() => {
                  replaceSkim(model, "practice");
                  refresh();
                }}
              >
                Practice
              </button>
            </div>
            <p className="chip font-mono text-xs">{hud.stoneLabel}</p>
            <p className="chip bg-lemon font-mono text-xs">{hud.scoreLabel}</p>
            {hud.mode === "practice" && hud.showShare && hud.phase !== "results" ? (
              <button
                type="button"
                className="btn btn-tiny btn-ghost"
                onClick={() => {
                  replaceSkim(model, "practice");
                  refresh();
                }}
              >
                New pond
              </button>
            ) : null}
          </div>
          {hud.phase === "aim" && hud.lastLabel ? (
            <p className="max-w-xs rounded-full border-2 border-ink bg-paper/95 px-3 py-1 text-center text-xs font-extrabold leading-snug">
              {hud.lastLabel}
            </p>
          ) : null}
        </div>
        {hud.hint ? (
          <p className="absolute inset-x-3 bottom-3 z-10 text-center">
            <span className="hud-hint text-sm">{hud.hint}</span>
          </p>
        ) : null}
        {hud.phase === "results" ? (
          <div className="results-card pointer-events-auto absolute left-1/2 top-1/2 z-20 max-h-[min(78%,560px)] w-[min(92%,440px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto p-5 text-center">
            <p className="kicker">Daily pond</p>
            <h2 className="mt-2 font-serif text-4xl">{hud.rank}</h2>
            <p className="mt-2 text-sm font-bold text-ink-soft">{hud.blurb}</p>
            <p className="mt-3 font-mono text-sm font-bold">{hud.scoreLabel}</p>
            <p className="mt-1 font-mono text-xs">{hud.bestLabel}</p>
            <pre className="mt-4 whitespace-pre-wrap text-left font-mono text-xs leading-relaxed">{hud.share}</pre>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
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
              <PlayNextLink slug="skim" />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
