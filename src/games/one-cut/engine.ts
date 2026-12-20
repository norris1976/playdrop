import { sfx } from "@/lib/audio";
import { motionScale } from "@/lib/canvas";
import { dailyIndex, utcDateKey } from "@/lib/daily";
import {
  type PreparedShape,
  type Pt,
  type SplitSuccess,
  centroid,
  dailyShapes,
  fitPoints,
  practiceShape,
  splitPolygon,
  squareEmoji,
} from "@/lib/geometry";
import { SITE_URL } from "@/lib/site";
import { readNumber, writeNumber } from "@/lib/storage";

export type CutMode = "daily" | "practice";

type Piece = {
  poly: Pt[];
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  rot: number;
  vr: number;
  targetRot: number;
};

type Confetti = { x: number; y: number; vx: number; vy: number; life: number; color: string };

type CutRecord = {
  points: number;
  accuracy: number;
  delta: number;
  west: number;
  east: number;
  label: string;
};

export type OneHud = {
  mode: CutMode;
  phase: "ready" | "split" | "summary";
  progress: string;
  name: string;
  hint: string;
  west: string;
  east: string;
  accuracy: string;
  label: string;
  perfect: boolean;
  totalLabel: string;
  bestLabel: string;
  share: string;
  showShare: boolean;
  message: string;
};

export type OneModel = {
  mode: CutMode;
  dateKey: string;
  day: number;
  shapes: PreparedShape[];
  index: number;
  fitted: Pt[];
  fill: string;
  name: string;
  phase: "ready" | "split" | "summary";
  dragStart: Pt | null;
  drag: Pt | null;
  pieces: Piece[];
  split: SplitSuccess | null;
  cutNorm: { x1: number; y1: number; x2: number; y2: number } | null;
  cuts: CutRecord[];
  confetti: Confetti[];
  time: number;
  best: number;
  message: string;
  messageLife: number;
  shake: number;
  w: number;
  h: number;
  hudDirty: boolean;
  practiceSeed: number;
};

const CONFETTI = ["#D95D39", "#E9B44C", "#2B594B", "#2E5A88", "#171A1D"];

function shapeSet(mode: CutMode, dateKey: string, practiceSeed: number): PreparedShape[] {
  if (mode === "daily") return dailyShapes(dateKey);
  return Array.from({ length: 5 }, (_, index) => practiceShape((practiceSeed + index * 101) >>> 0));
}

export function createOne(mode: CutMode = "daily"): OneModel {
  const dateKey = utcDateKey();
  const practiceSeed = (Date.now() ^ Math.floor(Math.random() * 1_000_000)) >>> 0;
  const bestKey = mode === "daily" ? `playdrop-one-cut-${dateKey}` : "playdrop-one-cut-practice";
  const model: OneModel = {
    mode,
    dateKey,
    day: Math.max(1, dailyIndex(dateKey)),
    shapes: shapeSet(mode, dateKey, practiceSeed),
    index: 0,
    fitted: [],
    fill: "#D95D39",
    name: "",
    phase: "ready",
    dragStart: null,
    drag: null,
    pieces: [],
    split: null,
    cutNorm: null,
    cuts: [],
    confetti: [],
    time: 0,
    best: readNumber(bestKey) ?? 0,
    message: "",
    messageLife: 0,
    shake: 0,
    w: 0,
    h: 0,
    hudDirty: true,
    practiceSeed,
  };
  return model;
}

export function replaceOne(model: OneModel, mode: CutMode) {
  Object.assign(model, createOne(mode));
  model.hudDirty = true;
}

function total(model: OneModel): number {
  return model.cuts.reduce((sum, cut) => sum + cut.points, 0);
}

export function snapshot(model: OneModel): OneHud {
  const split = model.split;
  const bestCut = model.cuts.reduce<CutRecord | null>(
    (best, cut) => (!best || cut.delta < best.delta ? cut : best),
    null,
  );
  const icons = model.cuts.map((cut) => squareEmoji(cut.delta)).join("");
  const share = [
    `${model.mode === "daily" ? `ONE CUT #${model.day}` : "ONE CUT practice"} · ${total(model)}/500`,
    `✂️${icons}`,
    bestCut ? `Best ${bestCut.west.toFixed(1)}% / ${bestCut.east.toFixed(1)}%` : "",
    `${SITE_URL}/games/one-cut`,
  ]
    .filter(Boolean)
    .join("\n");
  return {
    mode: model.mode,
    phase: model.phase,
    progress: `Shape ${Math.min(model.shapes.length, model.index + 1)} of ${model.shapes.length}`,
    name: model.name,
    hint: model.phase === "ready" ? "Drag one straight cut through the shape" : "",
    west: split ? `${split.westPct.toFixed(1)}%` : "",
    east: split ? `${split.eastPct.toFixed(1)}%` : "",
    accuracy: split ? `${split.accuracy.toFixed(1)}%` : "",
    label: split?.label ?? "",
    perfect: !!split && split.accuracy >= 99,
    totalLabel: `${total(model)} / 500`,
    bestLabel: model.best > 0 ? `Best ${model.best}` : "",
    share,
    showShare: model.phase === "summary",
    message: model.messageLife > 0 ? model.message : "",
  };
}

function refit(model: OneModel) {
  const shape = model.shapes[model.index];
  if (!shape || model.w < 2 || model.h < 2) return;
  model.name = shape.name;
  model.fill = shape.fill;
  const radius = Math.min(model.w, model.h) * 0.27;
  model.fitted = fitPoints(shape.points, model.w / 2, model.h * 0.44, radius);
}

function extend(a: Pt, b: Pt): [Pt, Pt] {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = (dx / len) * 4000;
  const uy = (dy / len) * 4000;
  return [
    { x: a.x - ux, y: a.y - uy },
    { x: b.x + ux, y: b.y + uy },
  ];
}

function applyCut(model: OneModel, a: Pt, b: Pt, animate: boolean) {
  const [start, end] = extend(a, b);
  const result = splitPolygon(model.fitted, start, end);
  if (!result.ok) {
    if (animate) {
      model.message = result.reason;
      model.messageLife = 1.3;
      model.shake = 8;
      model.hudDirty = true;
    }
    return;
  }
  const westC = centroid(result.west);
  const eastC = centroid(result.east);
  let nx = end.y - start.y;
  let ny = start.x - end.x;
  const nlen = Math.hypot(nx, ny) || 1;
  nx /= nlen;
  ny /= nlen;
  if ((eastC.x - westC.x) * nx + (eastC.y - westC.y) * ny < 0) {
    nx *= -1;
    ny *= -1;
  }
  const gap = 34;
  const make = (poly: Pt[], sign: number, rot: number): Piece => ({
    poly,
    ox: animate ? 0 : sign * nx * gap,
    oy: animate ? 0 : sign * ny * gap,
    vx: animate ? sign * nx * 40 : 0,
    vy: animate ? sign * ny * 40 : 0,
    tx: sign * nx * gap,
    ty: sign * ny * gap,
    rot: 0,
    vr: 0,
    targetRot: rot,
  });
  model.pieces = [make(result.west, -1, -0.06), make(result.east, 1, 0.07)];
  model.split = result;
  model.phase = model.phase === "summary" ? "summary" : "split";
  model.drag = null;
  model.dragStart = null;
  if (animate) {
    model.cuts.push({
      points: result.points,
      accuracy: result.accuracy,
      delta: result.delta,
      west: result.westPct,
      east: result.eastPct,
      label: result.label,
    });
    model.cutNorm = {
      x1: a.x / model.w,
      y1: a.y / model.h,
      x2: b.x / model.w,
      y2: b.y / model.h,
    };
    sfx.slice();
    sfx.chime(result.accuracy);
    if (result.accuracy >= 99) {
      const c = centroid(model.fitted);
      for (let i = 0; i < 42; i++) {
        const angle = (Math.PI * 2 * i) / 42;
        const speed = 80 + Math.random() * 220;
        model.confetti.push({
          x: c.x,
          y: c.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 80,
          life: 0.9 + Math.random() * 0.4,
          color: CONFETTI[i % CONFETTI.length],
        });
      }
    }
    model.hudDirty = true;
  }
}

export function ensureFit(model: OneModel, w: number, h: number) {
  if (model.w === w && model.h === h && model.fitted.length > 0) return;
  model.w = w;
  model.h = h;
  refit(model);
  if (model.cutNorm && model.phase !== "ready") {
    applyCut(
      model,
      { x: model.cutNorm.x1 * w, y: model.cutNorm.y1 * h },
      { x: model.cutNorm.x2 * w, y: model.cutNorm.y2 * h },
      false,
    );
  }
}

export function pointerDown(model: OneModel, sx: number, sy: number) {
  if (model.phase !== "ready") return;
  sfx.unlock();
  model.dragStart = { x: sx, y: sy };
  model.drag = { x: sx, y: sy };
}

export function pointerMove(model: OneModel, sx: number, sy: number) {
  if (!model.dragStart || model.phase !== "ready") return;
  model.drag = { x: sx, y: sy };
}

export function pointerUp(model: OneModel) {
  if (!model.dragStart || !model.drag || model.phase !== "ready") return;
  const distance = Math.hypot(model.drag.x - model.dragStart.x, model.drag.y - model.dragStart.y);
  const start = model.dragStart;
  const end = model.drag;
  model.dragStart = null;
  model.drag = null;
  if (distance < 24) {
    model.message = "Drag a longer cut.";
    model.messageLife = 1;
    model.hudDirty = true;
    return;
  }
  applyCut(model, start, end, true);
}

export function nextShape(model: OneModel) {
  if (model.phase !== "split") return;
  if (model.index + 1 >= model.shapes.length) {
    model.phase = "summary";
    const score = total(model);
    const key =
      model.mode === "daily" ? `playdrop-one-cut-${model.dateKey}` : "playdrop-one-cut-practice";
    if (score >= model.best) {
      model.best = score;
      writeNumber(key, score);
    }
  } else {
    model.index += 1;
    model.phase = "ready";
    model.pieces = [];
    model.split = null;
    model.cutNorm = null;
    model.confetti = [];
    model.w = 0;
  }
  model.hudDirty = true;
}

export function tick(model: OneModel, dt: number) {
  model.time += dt;
  if (model.messageLife > 0) {
    model.messageLife -= dt;
    if (model.messageLife <= 0) model.hudDirty = true;
  }
  model.shake = Math.max(0, model.shake - dt * 28);
  const scale = motionScale();
  for (const piece of model.pieces) {
    const step = dt * scale;
    const ax = (piece.tx - piece.ox) * 62 - piece.vx * 9;
    const ay = (piece.ty - piece.oy) * 62 - piece.vy * 9;
    piece.vx += ax * step;
    piece.vy += ay * step;
    piece.ox += piece.vx * step;
    piece.oy += piece.vy * step;
    const ar = (piece.targetRot - piece.rot) * 40 - piece.vr * 8;
    piece.vr += ar * step;
    piece.rot += piece.vr * step;
  }
  model.confetti = model.confetti.filter((bit) => {
    bit.vy += 420 * dt;
    bit.x += bit.vx * dt;
    bit.y += bit.vy * dt;
    bit.life -= dt;
    return bit.life > 0;
  });
}

function drawPoly(
  ctx: CanvasRenderingContext2D,
  poly: Pt[],
  ox: number,
  oy: number,
  rot: number,
  fill: string,
) {
  if (poly.length < 3) return;
  const c = centroid(poly);
  ctx.save();
  ctx.translate(c.x + ox, c.y + oy);
  ctx.rotate(rot);
  ctx.beginPath();
  poly.forEach((point, index) => {
    const x = point.x - c.x;
    const y = point.y - c.y;
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineJoin = "round";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#171A1D";
  ctx.stroke();
  ctx.restore();
}

export function draw(model: OneModel, ctx: CanvasRenderingContext2D, w: number, h: number) {
  ensureFit(model, w, h);
  ctx.fillStyle = "#FAF6EE";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(23,26,29,0.06)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= w; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  const shakeX = model.shake > 0 ? Math.sin(model.time * 40) * model.shake : 0;
  ctx.save();
  ctx.translate(shakeX, 0);
  if (model.phase === "ready") {
    drawPoly(ctx, model.fitted, 0, 0, 0, model.fill);
  } else {
    for (const piece of model.pieces) {
      drawPoly(ctx, piece.poly, piece.ox, piece.oy, piece.rot, model.fill);
    }
  }
  ctx.restore();
  if (model.drag && model.dragStart && model.phase === "ready") {
    const [a, b] = extend(model.dragStart, model.drag);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    ctx.strokeStyle = "#171A1D";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
  for (const bit of model.confetti) {
    ctx.globalAlpha = Math.max(0, Math.min(1, bit.life));
    ctx.fillStyle = bit.color;
    ctx.fillRect(bit.x, bit.y, 6, 8);
  }
  ctx.globalAlpha = 1;
}
