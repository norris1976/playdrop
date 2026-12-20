"use client";

import { useEffect, useRef, useState } from "react";
import { ShareBar } from "@/components/share-bar";
import { fitCanvas } from "@/lib/canvas";
import {
  type OneHud,
  type OneModel,
  createOne,
  draw,
  nextShape,
  pointerDown,
  pointerMove,
  pointerUp,
  replaceOne,
  snapshot,
  tick,
} from "@/games/one-cut/engine";

export default function OneCutGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const modelRef = useRef<OneModel | null>(null);
  if (!modelRef.current) modelRef.current = createOne("daily");
  const model = modelRef.current;
  const [hud, setHud] = useState<OneHud>(() => snapshot(model));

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

  function localPoint(event: React.PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  return (
    <div className="relative h-full w-full bg-[#FAF6EE]">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full touch-none"
        role="application"
        aria-label="ONE CUT. Drag a straight line across the shape to split it in half."
        onContextMenu={(event) => event.preventDefault()}
        onPointerDown={(event) => {
          const point = localPoint(event);
          pointerDown(model, point.x, point.y);
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const point = localPoint(event);
          pointerMove(model, point.x, point.y);
        }}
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
                replaceOne(model, "daily");
                refresh();
              }}
            >
              Daily
            </button>
            <button
              type="button"
              className={hud.mode === "practice" ? "bg-ink px-3 py-2 text-paper" : "px-3 py-2"}
              onClick={() => {
                replaceOne(model, "practice");
                refresh();
              }}
            >
              Practice
            </button>
          </div>
          <p className="ink-card-tight bg-paper px-3 py-2 text-sm font-semibold">
            {hud.progress}
            {hud.name ? ` · ${hud.name}` : ""}
          </p>
          <p className="ink-card-tight bg-paper px-3 py-2 text-sm">{hud.totalLabel}</p>
        </div>
        {hud.message ? (
          <p className="absolute left-1/2 top-32 -translate-x-1/2 bg-paper px-3 py-1 text-sm font-medium" role="status">
            {hud.message}
          </p>
        ) : null}
        {hud.hint && hud.phase === "ready" ? (
          <p className="absolute bottom-5 left-1/2 -translate-x-1/2 text-sm font-medium">{hud.hint}</p>
        ) : null}
        {hud.phase === "split" ? (
          <div className="pointer-events-auto absolute bottom-4 left-1/2 w-[min(92%,420px)] -translate-x-1/2 ink-card bg-paper p-4 text-center">
            <p className="font-serif text-4xl font-semibold">
              {hud.west} / {hud.east}
            </p>
            <p className="mt-1 text-sm font-semibold">
              {hud.accuracy} {hud.perfect ? "PERFECT" : hud.label}
            </p>
            <button
              type="button"
              className="btn btn-tiny mt-3"
              onClick={() => {
                nextShape(model);
                refresh();
              }}
            >
              {hud.progress.startsWith("Shape 5") ? "See score" : "Next shape"}
            </button>
          </div>
        ) : null}
        {hud.phase === "summary" ? (
          <div className="pointer-events-auto absolute left-1/2 top-1/2 w-[min(92%,440px)] -translate-x-1/2 -translate-y-1/2 ink-card bg-paper p-5 text-center">
            <p className="kicker">{hud.mode === "daily" ? "Daily cut" : "Practice set"}</p>
            <h2 className="mt-2 font-serif text-5xl font-semibold">{hud.totalLabel}</h2>
            <p className="mt-2 text-sm">{hud.bestLabel}</p>
            <pre className="mt-4 whitespace-pre-wrap text-left font-sans text-sm leading-relaxed">{hud.share}</pre>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <ShareBar text={hud.share} />
              <button
                type="button"
                className="btn btn-tiny"
                onClick={() => {
                  replaceOne(model, hud.mode);
                  refresh();
                }}
              >
                {hud.mode === "daily" ? "Replay daily" : "New set"}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
