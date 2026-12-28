"use client";

import { useEffect, useRef, useState } from "react";
import { DailyProgressStrip } from "@/components/daily-progress-strip";
import { PlayNextLink } from "@/components/play-next-link";
import { PostcardActions } from "@/components/postcard-actions";
import { fitCanvas } from "@/lib/canvas";
import { dailyIndex, utcDateKey } from "@/lib/daily";
import { type PostcardSpec, canonicalPostcardHost, sharePostcardImage } from "@/lib/postcard";
import { publishCabinetMode } from "@/lib/cabinet-mode";
import { readDailyProgress } from "@/lib/progress";
import {
  type OneHud,
  type OneModel,
  createOne,
  draw,
  nextShape,
  pointerCancel,
  pointerDown,
  pointerMove,
  pointerUp,
  replaceOne,
  snapshot,
  tick,
} from "@/games/one-cut/engine";

function SharePreview({ hud }: { hud: OneHud }) {
  const squares = [...hud.shareIcons.replace(/^✂️/, "")];
  const urlParts = hud.shareUrl.split(/(?<=\/)/);
  return (
    <div className="mt-4 rounded-2xl border-2 border-ink bg-butter px-3 py-3 text-center">
      <p className="font-mono text-xs font-bold leading-snug">{hud.shareTitle}</p>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5" aria-hidden>
        <span className="text-xl leading-none">✂️</span>
        {squares.map((square, index) => (
          <span
            key={`${index}-${square}`}
            className="grid h-8 w-8 place-items-center rounded-lg border-2 border-ink bg-paper text-lg leading-none shadow-[0_2px_0_#1B1530]"
          >
            {square}
          </span>
        ))}
      </div>
      {hud.shareBest ? <p className="mt-2 font-mono text-xs font-bold">{hud.shareBest}</p> : null}
      <p className="mt-2 font-mono text-[11px] leading-snug text-ink-soft">
        {urlParts.map((part, index) => (
          <span key={`${index}-${part}`}>
            {part}
            {index < urlParts.length - 1 ? <wbr /> : null}
          </span>
        ))}
      </p>
    </div>
  );
}

export default function OneCutGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const modelRef = useRef<OneModel | null>(null);
  if (!modelRef.current) modelRef.current = createOne("daily");
  const model = modelRef.current;
  const [hud, setHud] = useState<OneHud>(() => snapshot(model));

  useEffect(() => {
    publishCabinetMode(hud.mode);
    return () => publishCabinetMode("daily");
  }, [hud.mode]);
  const [shareNote, setShareNote] = useState<string | null>(null);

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

  function note(message: string) {
    setShareNote(message);
    window.setTimeout(() => setShareNote(null), 1600);
  }

  async function copyShare() {
    try {
      await navigator.clipboard.writeText(hud.share);
      note("Copied");
    } catch {
      note("Copy blocked");
    }
  }

  function postcardSpec(): PostcardSpec {
    const dateKey = utcDateKey();
    const progress = readDailyProgress(dateKey);
    return {
      kicker: hud.mode === "daily" ? `Daily #${dailyIndex(dateKey)}` : "Practice set",
      title: "ONE CUT",
      score: hud.totalLabel,
      detail: hud.shareBest || hud.bestLabel,
      visual: [hud.shareIcons],
      streak: progress.streak,
      url: `${canonicalPostcardHost()}/games/one-cut`,
      filename: `playdrop-one-cut-${dateKey}.png`,
    };
  }

  async function shareScore() {
    const imageResult = await sharePostcardImage(postcardSpec(), hud.share, "none");
    if (imageResult === "shared" || imageResult === "cancelled") return;
    try {
      if (navigator.share) {
        await navigator.share({ text: hud.share });
        return;
      }
    } catch {
      return;
    }
    await copyShare();
  }

  return (
    <div className="relative h-full w-full bg-[#FFF1DC]">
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
          pointerCancel(model);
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
                  replaceOne(model, "daily");
                  refresh();
                }}
              >
                Daily
              </button>
              <button
                type="button"
                className={hud.mode === "practice" ? "bg-ink text-butter" : ""}
                onClick={() => {
                  replaceOne(model, "practice");
                  refresh();
                }}
              >
                Practice
              </button>
            </div>
            <p className="chip font-mono text-xs">
              {hud.progress}
              {hud.name ? ` · ${hud.name}` : ""}
            </p>
            <p className="chip bg-lemon font-mono text-xs">{hud.totalLabel}</p>
          </div>
          {hud.message ? (
            <p className="rounded-full border-2 border-ink bg-paper px-3 py-1 text-sm font-extrabold" role="status">
              {hud.message}
            </p>
          ) : null}
        </div>
        {hud.hint && hud.phase === "ready" && !hud.dragging ? (
          <p className="absolute inset-x-3 bottom-3 z-10 text-center">
            <span className="hud-hint text-sm">{hud.hint}</span>
          </p>
        ) : null}
        {hud.phase === "split" ? (
          <div className="results-card pointer-events-auto absolute bottom-3 left-1/2 z-20 w-[min(92%,420px)] -translate-x-1/2 p-4 text-center">
            <p className="font-serif text-4xl">
              {hud.west} / {hud.east}
            </p>
            <p className="mt-1 font-mono text-xs font-bold">{hud.resultLabel}</p>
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
          <div className="results-card pointer-events-auto absolute left-1/2 top-1/2 z-20 max-h-[min(86%,640px)] w-[min(92%,440px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto p-5 text-center">
            <p className="kicker">{hud.mode === "daily" ? "Daily cut" : "Practice set"}</p>
            <h2 className="mt-2 font-serif text-5xl">{hud.totalLabel}</h2>
            <p className="mt-2 font-mono text-xs">{hud.bestLabel}</p>
            <SharePreview hud={hud} />
            <div className="mt-4 flex flex-col items-center gap-2">
              <button type="button" className="btn w-full max-w-[240px]" onClick={() => void shareScore()}>
                Share
              </button>
              <PostcardActions spec={postcardSpec()} shareText={hud.share} />
              <div className="flex flex-wrap justify-center gap-2">
                <button type="button" className="btn btn-tiny btn-ghost" onClick={() => void copyShare()}>
                  Copy
                </button>
                <button
                  type="button"
                  className="btn btn-tiny btn-ghost"
                  onClick={() => {
                    replaceOne(model, hud.mode);
                    refresh();
                  }}
                >
                  {hud.mode === "daily" ? "Replay daily" : "New set"}
                </button>
                {hud.mode === "practice" ? <PlayNextLink slug="one-cut" /> : null}
              </div>
              {shareNote ? (
                <span className="text-xs font-semibold" role="status">
                  {shareNote}
                </span>
              ) : null}
            </div>
            {hud.mode === "daily" ? <DailyProgressStrip currentSlug="one-cut" /> : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
