"use client";

import { useEffect, useRef, useState } from "react";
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
  type SugarHud,
  type SugarModel,
  createSugar,
  draw,
  onKeyDown,
  onKeyUp,
  pointerCancel,
  pointerDown,
  pointerMove,
  pointerUp,
  replaceSugar,
  showHint,
  snapshot,
  tick,
} from "@/games/sugarline/engine";

export default function SugarlineGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const modelRef = useRef<SugarModel | null>(null);
  if (!modelRef.current) modelRef.current = createSugar("daily");
  const model = modelRef.current;
  const [hud, setHud] = useState<SugarHud>(() => snapshot(model));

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
    const down = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      onKeyDown(model, event);
      if (model.hudDirty) {
        model.hudDirty = false;
        setHud(snapshot(model));
      }
    };
    const up = (event: KeyboardEvent) => onKeyUp(model, event);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [model]);

  function refresh() {
    model.hudDirty = false;
    setHud(snapshot(model));
  }

  function postcardSpec(): PostcardSpec {
    const dateKey = utcDateKey();
    const progress = readDailyProgress(dateKey);
    return {
      kicker: hud.mode === "daily" ? `Daily #${dailyIndex(dateKey)}` : "Practice highway",
      title: "SUGARLINE",
      score: hud.totalLabel,
      detail: hud.comboBestLabel,
      visual: [hud.share.split("\n")[1] ?? "🏁"],
      streak: progress.streak,
      url: `${canonicalPostcardHost()}/games/sugarline`,
      filename: `playdrop-sugarline-${dateKey}.png`,
      badge: "Game of the Week",
    };
  }

  const daily = hud.mode === "daily";

  return (
    <div className="relative h-full w-full select-none bg-[#FF6BA8]">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full touch-none select-none"
        style={{ touchAction: "none" }}
        role="application"
        aria-label="SUGARLINE. Hold the left or right half of the screen to steer. Drift through the peppermint gates. Arrow keys and A D also steer."
        onContextMenu={(event) => event.preventDefault()}
        onPointerDown={(event) => {
          if (model.activePointer !== null && model.activePointer !== event.pointerId) return;
          pointerDown(model, event.currentTarget, event.clientX, event.pointerId);
          event.currentTarget.setPointerCapture(event.pointerId);
          refresh();
        }}
        onPointerMove={(event) => pointerMove(model, event.currentTarget, event.clientX, event.pointerId)}
        onPointerUp={(event) => {
          pointerUp(model, event.pointerId);
          refresh();
        }}
        onPointerCancel={(event) => {
          pointerCancel(model, event.pointerId);
          refresh();
        }}
      />
      <div className="pointer-events-none absolute inset-0">
        <div className="pointer-events-auto flex flex-col gap-1.5 px-2.5 pt-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center justify-between gap-1.5 sm:justify-start">
            <div className="mode-switch text-sm">
              <button
                type="button"
                className={daily ? "bg-ink text-butter" : ""}
                aria-pressed={daily}
                onClick={() => {
                  replaceSugar(model, "daily");
                  refresh();
                }}
              >
                Daily
              </button>
              <button
                type="button"
                className={hud.mode === "practice" ? "bg-ink text-butter" : ""}
                aria-pressed={hud.mode === "practice"}
                onClick={() => {
                  replaceSugar(model, "practice");
                  refresh();
                }}
              >
                Practice
              </button>
            </div>
            <button
              type="button"
              className="touch-manipulation rounded-full border-2 border-ink bg-paper px-2.5 py-1 text-xs font-extrabold leading-none shadow-[0_2px_0_#1B1530]"
              onClick={() => {
                showHint(model);
                refresh();
              }}
            >
              Help
            </button>
          </div>
          <div className="flex items-center justify-center gap-1.5">
            <p className="rounded-full border-2 border-ink bg-lemon px-2.5 py-1 font-mono text-xs font-bold leading-none tabular-nums shadow-[0_2px_0_#1B1530] sm:text-sm">
              {hud.scoreLabel}
            </p>
            <p className="rounded-full border-2 border-ink bg-paper px-2.5 py-1 font-mono text-xs font-bold leading-none shadow-[0_2px_0_#1B1530] sm:text-sm">
              {hud.comboLabel}
            </p>
            <p className="rounded-full border-2 border-ink bg-paper px-2.5 py-1 font-mono text-xs font-bold leading-none shadow-[0_2px_0_#1B1530] sm:text-sm">
              {hud.distLabel}
            </p>
          </div>
        </div>
        {hud.hint && hud.phase !== "results" ? (
          <p className="absolute inset-x-3 bottom-3 z-10 text-center">
            <span className="hud-hint text-sm">Hold LEFT or RIGHT to steer · drift through the gates</span>
          </p>
        ) : null}
        {hud.phase === "results" ? (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-2">
            <div className="results-card pointer-events-auto max-h-full w-[min(94%,420px)] overflow-y-auto p-3 text-center sm:p-4">
              <p className="kicker">{daily ? "Daily highway" : "Practice run"}</p>
              <h2 className="mt-1 font-serif text-3xl leading-none sm:text-4xl">{hud.rank}</h2>
              <p className="mt-2 text-sm font-bold text-ink-soft">{hud.blurb}</p>
              <p className="mt-2 font-mono text-sm font-bold">{hud.totalLabel}</p>
              <p className="mt-1 font-mono text-xs">
                {hud.distanceLabel} · {hud.comboBestLabel}
              </p>
              <p className="mt-1 font-mono text-xs">{hud.newBest ? "New personal best" : hud.bestLabel}</p>
              <ul className="mt-3 space-y-1 text-left font-mono text-[11px] leading-snug sm:text-xs">
                {hud.lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <ShareBar text={hud.share} />
                <PostcardActions spec={postcardSpec()} shareText={hud.share} />
                <button
                  type="button"
                  className="btn btn-tiny"
                  onClick={() => {
                    replaceSugar(model, hud.mode);
                    refresh();
                  }}
                >
                  {daily ? "Replay daily" : "New highway"}
                </button>
                {hud.mode === "practice" ? <PlayNextLink slug="sugarline" /> : null}
              </div>
              {daily ? <DailyProgressStrip currentSlug="sugarline" /> : null}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
