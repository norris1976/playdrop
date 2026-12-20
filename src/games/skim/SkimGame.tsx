"use client";

import { useEffect, useRef, useState } from "react";
import { fitCanvas } from "@/lib/canvas";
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
        <div className="pointer-events-auto absolute left-1/2 top-16 flex -translate-x-1/2 flex-wrap items-center justify-center gap-2">
          <div className="ink-card-tight flex overflow-hidden bg-paper text-sm font-semibold">
            <button
              type="button"
              className={hud.mode === "daily" ? "bg-ink px-3 py-2 text-paper" : "px-3 py-2"}
              onClick={() => {
                replaceSkim(model, "daily");
                refresh();
              }}
            >
              Daily
            </button>
            <button
              type="button"
              className={hud.mode === "practice" ? "bg-ink px-3 py-2 text-paper" : "px-3 py-2"}
              onClick={() => {
                replaceSkim(model, "practice");
                refresh();
              }}
            >
              Practice
            </button>
          </div>
          <p className="ink-card-tight bg-paper px-3 py-2 text-sm font-semibold">{hud.stoneLabel}</p>
          <p className="ink-card-tight bg-paper px-3 py-2 text-sm">{hud.scoreLabel}</p>
        </div>
        {hud.hint ? (
          <p className="absolute bottom-5 left-1/2 -translate-x-1/2 bg-paper/90 px-3 py-1 text-sm font-medium">
            {hud.hint}
          </p>
        ) : null}
        {hud.phase !== "results" && hud.lastLabel ? (
          <p className="absolute bottom-5 left-4 max-w-[12rem] text-sm font-medium text-ink">{hud.phase === "aim" ? hud.lastLabel : ""}</p>
        ) : null}
        {hud.phase === "results" ? (
          <div className="pointer-events-auto absolute left-1/2 top-1/2 w-[min(92%,440px)] -translate-x-1/2 -translate-y-1/2 ink-card bg-paper p-5 text-center">
            <p className="kicker">Daily pond</p>
            <h2 className="mt-2 font-serif text-4xl font-semibold">{hud.rank}</h2>
            <p className="mt-2 text-sm text-ink-soft">{hud.blurb}</p>
            <p className="mt-3 font-medium">{hud.scoreLabel}</p>
            <p className="mt-1 text-sm">{hud.bestLabel}</p>
            <pre className="mt-4 whitespace-pre-wrap text-left font-sans text-sm leading-relaxed">{hud.share}</pre>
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
            </div>
          </div>
        ) : null}
        {hud.mode === "practice" && hud.showShare && hud.phase !== "results" ? (
          <div className="pointer-events-auto absolute bottom-4 right-4 flex flex-col items-end gap-2">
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
          </div>
        ) : null}
      </div>
    </div>
  );
}
