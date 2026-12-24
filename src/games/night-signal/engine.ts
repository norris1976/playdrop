import { sfx } from "@/lib/audio";
import { motionScale, uiFont } from "@/lib/canvas";
import { dailyIndex, utcDateKey } from "@/lib/daily";
import { recordDailyCompletion } from "@/lib/progress";
import { SITE_URL } from "@/lib/site";
import {
  type BeamSeg,
  type EvalResult,
  type PuzzleDef,
  type RotKind,
  type RuntimeBoard,
  dailyBoards,
  evaluate,
  generatePractice,
  harbourEmoji,
  lightDir,
  modOf,
  nightRank,
} from "@/lib/signal";
import { readNumber, writeNumber } from "@/lib/storage";

export type SignalMode = "daily" | "practice";

type BoardState = {
  board: RuntimeBoard;
  moves: number;
  solved: boolean;
};

export type SignalObjective = "goal" | "reef" | "clear";

export type SignalButton = {
  text: string;
  kind: RotKind;
};

export type SignalHud = {
  mode: SignalMode;
  name: string;
  blurb: string;
  progress: string;
  harbour: string;
  moves: number;
  par: number;
  boatsLit: number;
  boatsTotal: number;
  reefsHit: number;
  objective: SignalObjective;
  solved: boolean;
  stars: string;
  message: string;
  labels: SignalButton[];
  rank: string;
  blurbRank: string;
  share: string;
  showSummary: boolean;
  showShare: boolean;
  totalLabel: string;
  isLast: boolean;
  parHint: boolean;
  pulseNext: boolean;
};

type Box = { x: number; y: number; cell: number; cols: number; rows: number };

type Spin = { index: number; from: number; to: number; u: number };

type Ripple = { x: number; y: number; age: number; kind: "water" | "tap" };

type Floater = { x: number; y: number; text: string; age: number };

type Spark = { x: number; y: number; vx: number; vy: number; age: number };

export type SignalModel = {
  mode: SignalMode;
  dateKey: string;
  day: number;
  boards: BoardState[];
  index: number;
  eval: EvalResult | null;
  time: number;
  flash: number;
  beamIn: number;
  spin: Spin | null;
  message: string;
  messageLife: number;
  showSummary: boolean;
  best: number;
  hudDirty: boolean;
  box: Box | null;
  pressIndex: number;
  pressLife: number;
  shake: number;
  nudge: number;
  parHint: number;
  onboard: boolean;
  onboardAge: number;
  mirrorTip: boolean;
  chromeTop: number;
  chromeBottom: number;
  ripples: Ripple[];
  floaters: Floater[];
  sparkles: Spark[];
  pops: number[];
};

const INK = "#1B1530";
const ONBOARD_KEY = "playdrop-signal-onboarded";
const MIRROR_TIP_KEY = "playdrop-signal-mirror-tip";
const REEF_BANNER = "Beam hitting a reef — tap lighthouse to turn";

function starCount(moves: number, par: number): number {
  if (moves <= par) return 3;
  if (moves <= par + 2) return 2;
  return 1;
}

function starString(moves: number, par: number): string {
  const count = starCount(moves, par);
  return `${"★".repeat(count)}${"☆".repeat(3 - count)}`;
}

function reducedMotion(): boolean {
  return motionScale() > 1;
}

function readFlag(key: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function writeFlag(key: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, "1");
  } catch {
    /* Private mode should not break a hint. */
  }
}

function buzz() {
  try {
    navigator.vibrate?.(12);
  } catch {
    /* Some browsers throw when vibration is blocked. */
  }
}

function fresh(mode: SignalMode): BoardState[] {
  if (mode === "practice") {
    return [{ board: generatePractice((Math.random() * 1e9) | 0), moves: 0, solved: false }];
  }
  return dailyBoards(utcDateKey()).map((board) => ({ board, moves: 0, solved: false }));
}

export function createSignal(mode: SignalMode = "daily"): SignalModel {
  const dateKey = utcDateKey();
  const boards = fresh(mode);
  const model: SignalModel = {
    mode,
    dateKey,
    day: Math.max(1, dailyIndex(dateKey)),
    boards,
    index: 0,
    eval: null,
    time: 0,
    flash: 0,
    beamIn: 1,
    spin: null,
    message: "",
    messageLife: 0,
    showSummary: false,
    best: readNumber(mode === "daily" ? `playdrop-signal-${dateKey}` : "playdrop-signal-practice") ?? 0,
    hudDirty: true,
    box: null,
    pressIndex: -1,
    pressLife: 0,
    shake: 0,
    nudge: 0,
    parHint: 0,
    onboard: !readFlag(ONBOARD_KEY),
    onboardAge: 0,
    mirrorTip: false,
    chromeTop: 0,
    chromeBottom: 0,
    ripples: [],
    floaters: [],
    sparkles: [],
    pops: [],
  };
  armBoard(model);
  return model;
}

export function replaceSignal(model: SignalModel, mode: SignalMode) {
  Object.assign(model, createSignal(mode));
  model.hudDirty = true;
}

export function setChrome(model: SignalModel, top: number, bottom: number) {
  model.chromeTop = Math.max(0, Math.round(top));
  model.chromeBottom = Math.max(0, Math.round(bottom));
}

export function showParHint(model: SignalModel) {
  model.parHint = model.parHint > 0.2 ? 0 : 2.6;
  model.hudDirty = true;
}

function current(model: SignalModel): BoardState {
  return model.boards[model.index] ?? model.boards[0];
}

function sync(model: SignalModel) {
  const state = current(model);
  model.eval = evaluate(state.board.def, state.board.rots);
  state.solved = model.eval.solved;
}

function hasMirror(def: PuzzleDef): boolean {
  return def.rotators.some((rotator) => rotator.kind === "mirror");
}

function armBoard(model: SignalModel) {
  const state = current(model);
  model.spin = null;
  model.beamIn = 1;
  model.pressIndex = -1;
  model.pressLife = 0;
  model.nudge = 0;
  model.shake = 0;
  model.ripples = [];
  model.floaters = [];
  model.sparkles = [];
  model.pops = state.board.def.markers.map(() => 0);
  sync(model);
  model.mirrorTip = hasMirror(state.board.def) && !readFlag(MIRROR_TIP_KEY);
  if (state.solved) hideTips(model);
  const reefs = model.eval?.reefsHit ?? 0;
  if (reefs > 0 && !state.solved) {
    model.flash = 1;
    model.message = REEF_BANNER;
    model.messageLife = 8;
  } else {
    model.flash = 0;
    model.message = "";
    model.messageLife = 0;
  }
}

function dismissOnboard(model: SignalModel) {
  if (!model.onboard) return;
  model.onboard = false;
  writeFlag(ONBOARD_KEY);
}

function dismissMirrorTip(model: SignalModel) {
  if (!model.mirrorTip) return;
  model.mirrorTip = false;
  writeFlag(MIRROR_TIP_KEY);
}

function hideTips(model: SignalModel) {
  dismissOnboard(model);
  dismissMirrorTip(model);
}

function rotatorButton(def: PuzzleDef, index: number): SignalButton {
  const kind = def.rotators[index]?.kind ?? "cardinal";
  const same = def.rotators.filter((rotator) => rotator.kind === kind).length;
  const ordinal = def.rotators.slice(0, index + 1).filter((rotator) => rotator.kind === kind).length;
  const base = kind === "mirror" ? "Flip Mirror" : kind === "diagonal" ? "Turn Lamp" : "Turn Lighthouse";
  return { kind, text: same > 1 ? `${base} ${ordinal}` : base };
}

function totals(model: SignalModel) {
  const moves = model.boards.reduce((sum, state) => sum + state.moves, 0);
  const par = model.boards.reduce((sum, state) => sum + state.board.par, 0);
  return { moves, par };
}

function objectiveOf(evalResult: EvalResult | null, solved: boolean): SignalObjective {
  if (solved) return "clear";
  if (
    evalResult &&
    evalResult.boatsTotal > 0 &&
    evalResult.boatsLit === evalResult.boatsTotal &&
    evalResult.reefsHit > 0
  ) {
    return "reef";
  }
  return "goal";
}

export function snapshot(model: SignalModel): SignalHud {
  const state = current(model);
  const evalResult = model.eval;
  const { moves, par } = totals(model);
  const done = model.boards.every((board) => board.solved);
  const rank = nightRank(moves, par);
  const row = model.boards.map((board) => harbourEmoji(board.moves, board.board.par)).join("");
  const share = [
    `NIGHT SIGNAL #${model.day} · ${moves} moves (Par ${par})`,
    `🏮${row}`,
    rank.name,
    `${SITE_URL}/games/night-signal`,
  ].join("\n");
  const solved = state.solved;
  return {
    mode: model.mode,
    name: state.board.def.name,
    blurb: state.board.def.blurb,
    progress: model.mode === "daily" ? `${model.index + 1} / ${model.boards.length}` : "Practice",
    harbour: model.mode === "daily" ? `Harbour ${model.index + 1}/${model.boards.length}` : "Practice",
    moves: state.moves,
    par: state.board.par,
    boatsLit: evalResult?.boatsLit ?? 0,
    boatsTotal: evalResult?.boatsTotal ?? 0,
    reefsHit: evalResult?.reefsHit ?? 0,
    objective: objectiveOf(evalResult, solved),
    solved,
    stars: solved ? starString(state.moves, state.board.par) : "",
    message: model.messageLife > 0 ? model.message : "",
    labels: state.board.def.rotators.map((_, index) => rotatorButton(state.board.def, index)),
    rank: done ? rank.name : "",
    blurbRank: done ? rank.blurb : "",
    share,
    showSummary: model.showSummary && done,
    showShare: model.showSummary && done,
    totalLabel: `${moves} moves · par ${par}`,
    isLast: model.index + 1 >= model.boards.length,
    parHint: model.parHint > 0,
    pulseNext: solved && model.mode === "daily" && !model.showSummary,
  };
}

function dirAngle(dir: number): number {
  return -Math.PI / 2 + (dir * Math.PI) / 4;
}

function pieceAngle(def: PuzzleDef, rots: number[], index: number): number {
  const rotator = def.rotators[index];
  if (rotator.kind === "mirror") return (rots[index] % 2 === 0 ? -1 : 1) * (Math.PI / 4);
  return dirAngle(lightDir(rotator.kind, rots[index] ?? 0));
}

function piecePoint(model: SignalModel, index: number): { x: number; y: number } | null {
  const box = model.box;
  if (!box) return null;
  const rotator = current(model).board.def.rotators[index];
  if (!rotator) return null;
  return {
    x: box.x + (rotator.x + 0.5) * box.cell,
    y: box.y + (rotator.y + 0.5) * box.cell,
  };
}

function spawnSparkles(model: SignalModel) {
  const state = current(model);
  const spots = state.board.def.markers.filter((marker) => marker.kind === "boat");
  const lights = state.board.def.rotators.filter((rotator) => rotator.kind !== "mirror");
  model.sparkles = [];
  for (const spot of [...spots, ...lights]) {
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI * 2 * i) / 6 + spot.x;
      model.sparkles.push({
        x: spot.x + 0.5,
        y: spot.y + 0.5,
        vx: Math.cos(angle) * 1.15,
        vy: Math.sin(angle) * 1.15 - 0.35,
        age: 0,
      });
    }
  }
}

export function rotate(model: SignalModel, index: number): boolean {
  const state = current(model);
  if (state.solved || model.showSummary) return false;
  const rotator = state.board.def.rotators[index];
  if (!rotator) return false;
  sfx.unlock();
  buzz();
  sfx.click();
  dismissOnboard(model);
  if (rotator.kind === "mirror") dismissMirrorTip(model);
  const beforeLit = model.eval?.lit.slice() ?? [];
  const before = model.eval?.boatsLit ?? 0;
  const beforeReef = model.eval?.reefsHit ?? 0;
  const from = pieceAngle(state.board.def, state.board.rots, index);
  state.board.rots[index] = (state.board.rots[index] + 1) % modOf(rotator.kind);
  state.moves += 1;
  const sweep = rotator.kind === "diagonal" ? Math.PI / 4 : Math.PI / 2;
  model.spin = { index, from, to: from + sweep, u: 0 };
  model.beamIn = 0;
  model.pressIndex = index;
  model.pressLife = 0.08;
  const point = piecePoint(model, index);
  if (point) model.ripples.push({ x: point.x, y: point.y, age: 0, kind: "tap" });
  sync(model);
  const after = model.eval?.boatsLit ?? 0;
  const reefs = model.eval?.reefsHit ?? 0;
  model.eval?.lit.forEach((on, marker) => {
    if (on && !beforeLit[marker]) {
      model.pops[marker] = 1;
      const spot = state.board.def.markers[marker];
      model.floaters.push({
        x: spot.x + 0.5,
        y: spot.y + 0.15,
        text: "+1 boat lit",
        age: 0,
      });
    }
  });
  if (after > before) sfx.boat();
  if (state.solved) hideTips(model);
  if (reefs > 0 && reefs >= beforeReef && !state.solved) {
    model.flash = 1;
    model.shake = reducedMotion() ? 0 : 0.42;
    model.message = "REEF HIT!";
    model.messageLife = 1.35;
    sfx.foghorn();
  } else if (state.solved) {
    model.message = "";
    model.messageLife = 0;
    spawnSparkles(model);
    sfx.chime(100);
    if (model.boards.every((board) => board.solved)) {
      model.showSummary = true;
      const { moves } = totals(model);
      const key = model.mode === "daily" ? `playdrop-signal-${model.dateKey}` : "playdrop-signal-practice";
      if (model.best === 0 || moves < model.best) {
        model.best = moves;
        writeNumber(key, moves);
      }
      if (model.mode === "daily") recordDailyCompletion("night-signal", model.dateKey);
    }
  } else {
    model.message = "";
    model.messageLife = 0;
  }
  model.hudDirty = true;
  return true;
}

export function resetHarbour(model: SignalModel) {
  const state = current(model);
  state.board.rots = state.board.initial.slice();
  state.moves = 0;
  state.solved = false;
  model.showSummary = false;
  armBoard(model);
  model.hudDirty = true;
  sfx.click();
}

export function nextHarbour(model: SignalModel) {
  if (model.index + 1 < model.boards.length) {
    model.index += 1;
    model.showSummary = false;
    armBoard(model);
    model.hudDirty = true;
    return;
  }
  if (model.boards.every((board) => board.solved)) {
    model.showSummary = true;
    model.hudDirty = true;
  }
}

export function tick(model: SignalModel, dt: number) {
  const step = dt * (reducedMotion() ? 3 : 1);
  model.time += dt;
  model.flash = Math.max(0, model.flash - dt * 1.4);
  model.beamIn = Math.min(1, model.beamIn + step / 0.18);
  model.pressLife = Math.max(0, model.pressLife - dt);
  model.shake = Math.max(0, model.shake - dt);
  model.nudge = Math.max(0, model.nudge - dt);
  if (model.spin) {
    model.spin.u = Math.min(1, model.spin.u + step / 0.16);
    if (model.spin.u >= 1) model.spin = null;
  }
  if (model.messageLife > 0) {
    model.messageLife -= dt;
    if (model.messageLife <= 0) model.hudDirty = true;
  }
  if (model.parHint > 0) {
    model.parHint = Math.max(0, model.parHint - dt);
    if (model.parHint === 0) model.hudDirty = true;
  }
  if (model.onboard) {
    model.onboardAge += dt;
    if (model.onboardAge >= 8) dismissOnboard(model);
  }
  for (let i = 0; i < model.pops.length; i++) {
    if (model.pops[i] > 0) model.pops[i] = Math.max(0, model.pops[i] - dt * 2.4);
  }
  const slow = reducedMotion() ? 0.2 : 1;
  for (const spark of model.sparkles) {
    spark.age += dt;
    spark.x += spark.vx * dt * slow;
    spark.y += spark.vy * dt * slow;
    spark.vy -= dt * 0.25 * slow;
  }
  model.sparkles = model.sparkles.filter((spark) => spark.age < 0.95);
  for (const floater of model.floaters) floater.age += dt;
  model.floaters = model.floaters.filter((floater) => floater.age < 1.15);
  for (const ripple of model.ripples) ripple.age += dt;
  model.ripples = model.ripples.filter((ripple) => ripple.age < (ripple.kind === "water" ? 0.55 : 0.42));
}

export function pointerAt(model: SignalModel, sx: number, sy: number) {
  const box = model.box;
  if (!box) return;
  const state = current(model);
  if (!state.solved && !model.showSummary) {
    let best = -1;
    let bestD = 0.92;
    state.board.def.rotators.forEach((rotator, index) => {
      const d = Math.hypot(
        rotator.x + 0.5 - (sx - box.x) / box.cell,
        rotator.y + 0.5 - (sy - box.y) / box.cell,
      );
      if (d < bestD) {
        bestD = d;
        best = index;
      }
    });
    if (best >= 0 && rotate(model, best)) return;
  }
  if (state.solved || model.showSummary) return;
  model.ripples.push({ x: sx, y: sy, age: 0, kind: "water" });
  model.nudge = 0.25;
  sfx.unlock();
}

function chartBox(w: number, h: number, cols: number, rows: number, topPad: number, bottomPad: number): Box {
  const side = w < 520 ? 16 : 28;
  const letterBand = 14;
  const top = Math.max(56, topPad) + letterBand;
  const bottom = Math.max(64, bottomPad);
  const cell = Math.max(16, Math.min((w - side * 2) / cols, (h - top - bottom) / rows));
  const gridW = cell * cols;
  const gridH = cell * rows;
  const extra = Math.max(0, h - top - bottom - gridH);
  return {
    x: (w - gridW) / 2,
    y: top + extra / 2,
    cell,
    cols,
    rows,
  };
}

function cellCenter(box: Box, x: number, y: number) {
  return { x: box.x + x * box.cell, y: box.y + y * box.cell };
}

function traceRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawTurnBadge(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.save();
  ctx.fillStyle = "#FFD23F";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(x, y, r * 0.46, Math.PI * 0.2, Math.PI * 1.55);
  ctx.stroke();
  const angle = Math.PI * 1.55;
  const ax = x + Math.cos(angle) * r * 0.46;
  const ay = y + Math.sin(angle) * r * 0.46;
  ctx.beginPath();
  ctx.moveTo(ax + r * 0.02, ay - r * 0.34);
  ctx.lineTo(ax, ay);
  ctx.lineTo(ax - r * 0.34, ay - r * 0.02);
  ctx.stroke();
  ctx.restore();
}

function drawLighthouse(ctx: CanvasRenderingContext2D, cell: number, angle: number, pressed: boolean) {
  const drop = pressed ? 1 : 4;
  ctx.translate(0, pressed ? 3 : 0);
  const tw = cell * 0.76;
  const th = cell * 0.32;
  const tx = -tw / 2;
  const ty = -cell * 0.02;
  ctx.save();
  traceRoundRect(ctx, tx, ty + drop, tw, th, cell * 0.1);
  ctx.fillStyle = "#061018";
  ctx.fill();
  traceRoundRect(ctx, tx, ty, tw, th, cell * 0.1);
  ctx.fillStyle = "#F6E7C4";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(tx + 7, ty + 4);
  ctx.lineTo(tx + tw - 7, ty + 4);
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.lineWidth = 2;
  ctx.stroke();

  const towerW = cell * 0.28;
  const towerH = cell * 0.62;
  const towerX = -towerW / 2;
  const towerY = ty - towerH + cell * 0.03;
  const bands = 4;
  for (let i = 0; i < bands; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#E10600" : "#FFFDF8";
    ctx.fillRect(towerX, towerY + (towerH / bands) * i, towerW, towerH / bands + 0.5);
  }
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.strokeRect(towerX, towerY, towerW, towerH);
  ctx.fillStyle = INK;
  ctx.fillRect(-cell * 0.03, ty - cell * 0.08, cell * 0.06, cell * 0.09);

  const galleryY = towerY - cell * 0.045;
  ctx.fillStyle = "#FFFDF8";
  ctx.fillRect(-cell * 0.15, galleryY, cell * 0.3, cell * 0.055);
  ctx.strokeRect(-cell * 0.15, galleryY, cell * 0.3, cell * 0.055);

  const lampY = galleryY + cell * 0.01;
  ctx.save();
  ctx.translate(0, lampY);
  ctx.rotate(angle);
  ctx.fillStyle = "#FFD166";
  ctx.beginPath();
  ctx.moveTo(cell * 0.04, 0);
  ctx.lineTo(cell * 0.18, -cell * 0.055);
  ctx.lineTo(cell * 0.18, cell * 0.055);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();

  const flare = ctx.createRadialGradient(0, lampY, 1, 0, lampY, cell * 0.16);
  flare.addColorStop(0, "rgba(255, 244, 210, 0.95)");
  flare.addColorStop(1, "rgba(255, 209, 102, 0)");
  ctx.fillStyle = flare;
  ctx.beginPath();
  ctx.arc(0, lampY, cell * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FFE9A0";
  ctx.beginPath();
  ctx.arc(0, lampY, cell * 0.055, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = "#E10600";
  ctx.beginPath();
  ctx.moveTo(-cell * 0.11, galleryY);
  ctx.lineTo(0, galleryY - cell * 0.16);
  ctx.lineTo(cell * 0.11, galleryY);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();

  drawTurnBadge(ctx, tx + tw - cell * 0.02, ty + th - cell * 0.02, Math.max(7, cell * 0.13));
  ctx.restore();
}

function drawMirror(ctx: CanvasRenderingContext2D, cell: number, angle: number, pressed: boolean) {
  const drop = pressed ? 1 : 4;
  ctx.translate(0, pressed ? 3 : 0);
  const radius = cell * 0.34;
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, drop, radius, 0, Math.PI * 2);
  ctx.fillStyle = "#061018";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = "#F27B52";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.7, 0, Math.PI * 2);
  ctx.fillStyle = "#FFF6E4";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-radius * 0.28, -radius * 0.28, radius * 0.16, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.fill();

  ctx.save();
  ctx.rotate(angle);
  ctx.lineCap = "round";
  ctx.strokeStyle = "#1C2430";
  ctx.lineWidth = Math.max(4, cell * 0.1);
  ctx.beginPath();
  ctx.moveTo(-radius * 0.58, 0);
  ctx.lineTo(radius * 0.58, 0);
  ctx.stroke();
  ctx.strokeStyle = "#C5D0DE";
  ctx.lineWidth = Math.max(2, cell * 0.045);
  ctx.beginPath();
  ctx.moveTo(-radius * 0.5, -cell * 0.02);
  ctx.lineTo(radius * 0.5, -cell * 0.02);
  ctx.stroke();
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = Math.max(1.2, cell * 0.02);
  ctx.beginPath();
  ctx.moveTo(-radius * 0.42, -cell * 0.045);
  ctx.lineTo(radius * 0.16, -cell * 0.045);
  ctx.stroke();
  ctx.restore();

  drawTurnBadge(ctx, radius * 0.68, radius * 0.68, Math.max(7, cell * 0.13));
  ctx.restore();
}

function drawLamp(ctx: CanvasRenderingContext2D, cell: number, angle: number, pressed: boolean) {
  const drop = pressed ? 1 : 4;
  ctx.translate(0, pressed ? 3 : 0);
  const tw = cell * 0.72;
  const th = cell * 0.72;
  const tx = -tw / 2;
  const ty = -th / 2;
  ctx.save();
  traceRoundRect(ctx, tx, ty + drop, tw, th, cell * 0.16);
  ctx.fillStyle = "#061018";
  ctx.fill();
  traceRoundRect(ctx, tx, ty, tw, th, cell * 0.16);
  ctx.fillStyle = "#FFE7B0";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();

  ctx.save();
  ctx.rotate(angle);
  ctx.fillStyle = "#7B5CFF";
  traceRoundRect(ctx, -cell * 0.06, -cell * 0.16, cell * 0.34, cell * 0.32, cell * 0.1);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = "#B9F6FF";
  ctx.beginPath();
  ctx.arc(cell * 0.12, 0, cell * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#FFE56A";
  ctx.beginPath();
  ctx.arc(cell * 0.12, 0, cell * 0.035, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawTurnBadge(ctx, tx + tw - cell * 0.04, ty + th - cell * 0.04, Math.max(7, cell * 0.13));
  ctx.restore();
}

function drawBoat(ctx: CanvasRenderingContext2D, cell: number, lit: boolean, pop: number) {
  const scale = 1 + Math.sin(Math.max(0, pop) * Math.PI) * 0.18;
  ctx.save();
  ctx.scale(scale, scale);
  if (lit) {
    const pool = ctx.createRadialGradient(0, cell * 0.12, 2, 0, cell * 0.1, cell * 0.5);
    pool.addColorStop(0, "rgba(255, 210, 70, 0.95)");
    pool.addColorStop(1, "rgba(255, 210, 70, 0)");
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.ellipse(0, cell * 0.12, cell * 0.48, cell * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.save();
    ctx.setLineDash([Math.max(3, cell * 0.08), Math.max(3, cell * 0.055)]);
    ctx.strokeStyle = "rgba(244, 226, 186, 0.95)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, cell * 0.02, cell * 0.42, cell * 0.4, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.beginPath();
  ctx.moveTo(-cell * 0.34, cell * 0.04);
  ctx.lineTo(cell * 0.16, cell * 0.04);
  ctx.lineTo(cell * 0.36, cell * 0.14);
  ctx.lineTo(cell * 0.12, cell * 0.24);
  ctx.lineTo(-cell * 0.3, cell * 0.24);
  ctx.quadraticCurveTo(-cell * 0.44, cell * 0.14, -cell * 0.34, cell * 0.04);
  ctx.closePath();
  ctx.fillStyle = lit ? "#FFE7B0" : "#F6E4C4";
  ctx.fill();
  ctx.lineWidth = 2.25;
  ctx.strokeStyle = INK;
  ctx.lineJoin = "round";
  ctx.stroke();

  ctx.fillStyle = lit ? "#FFF6DE" : "#E7D3AE";
  ctx.fillRect(-cell * 0.08, -cell * 0.08, cell * 0.16, cell * 0.14);
  ctx.strokeRect(-cell * 0.08, -cell * 0.08, cell * 0.16, cell * 0.14);

  ctx.beginPath();
  ctx.moveTo(cell * 0.08, cell * 0.02);
  ctx.lineTo(cell * 0.08, -cell * 0.34);
  ctx.lineWidth = 2.25;
  ctx.stroke();

  if (lit) {
    const glow = ctx.createRadialGradient(cell * 0.08, -cell * 0.36, 1, cell * 0.08, -cell * 0.36, cell * 0.2);
    glow.addColorStop(0, "rgba(255, 228, 120, 0.95)");
    glow.addColorStop(1, "rgba(255, 196, 60, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cell * 0.08, -cell * 0.36, cell * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = lit ? "#FFE56A" : "#8D7B62";
  ctx.beginPath();
  ctx.arc(cell * 0.08, -cell * 0.36, cell * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = INK;
  ctx.stroke();

  if (lit) {
    ctx.fillStyle = "#3DDC97";
    ctx.beginPath();
    ctx.arc(cell * 0.28, -cell * 0.16, cell * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cell * 0.23, -cell * 0.16);
    ctx.lineTo(cell * 0.27, -cell * 0.11);
    ctx.lineTo(cell * 0.34, -cell * 0.22);
    ctx.lineWidth = 1.8;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
  }
  ctx.restore();
}

function traceReef(ctx: CanvasRenderingContext2D, cell: number) {
  const points = [
    [0, -0.46],
    [0.16, -0.3],
    [0.4, -0.2],
    [0.28, 0.02],
    [0.44, 0.18],
    [0.2, 0.26],
    [0.32, 0.44],
    [0.02, 0.34],
    [-0.18, 0.46],
    [-0.38, 0.26],
    [-0.26, 0.08],
    [-0.44, -0.06],
    [-0.3, -0.26],
    [-0.12, -0.38],
  ];
  ctx.beginPath();
  points.forEach(([x, y], index) => {
    const px = x * cell;
    const py = y * cell;
    if (index === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
}

function drawReef(ctx: CanvasRenderingContext2D, cell: number, hit: boolean, time: number, flash: number) {
  const reduced = reducedMotion();
  const wave = reduced ? 0.65 : 0.5 + 0.5 * Math.sin(time * 6.4);
  const glow = hit ? 0.28 + wave * 0.45 + flash * 0.25 : 0.2;
  const under = ctx.createRadialGradient(0, cell * 0.08, 2, 0, cell * 0.06, cell * 0.58);
  under.addColorStop(0, `rgba(255, 64, 64, ${glow})`);
  under.addColorStop(1, "rgba(255, 64, 64, 0)");
  ctx.fillStyle = under;
  ctx.beginPath();
  ctx.ellipse(0, cell * 0.08, cell * 0.5, cell * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();

  traceReef(ctx, cell);
  ctx.fillStyle = hit ? "#FF5C5C" : "#E24A4A";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = hit ? "#FFD0D0" : "#FF8D8D";
  ctx.stroke();
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = INK;
  ctx.stroke();

  ctx.fillStyle = "rgba(120, 18, 28, 0.28)";
  ctx.beginPath();
  ctx.moveTo(-cell * 0.08, -cell * 0.02);
  ctx.lineTo(cell * 0.08, cell * 0.08);
  ctx.lineTo(-cell * 0.12, cell * 0.16);
  ctx.closePath();
  ctx.fill();

  if (hit) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 70, 70, ${0.55 + wave * 0.4})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, cell * (0.5 + (reduced ? 0 : wave * 0.04)), 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = `rgba(255, 90, 80, ${0.8})`;
    const sparks = 6;
    for (let i = 0; i < sparks; i++) {
      const angle = (i / sparks) * Math.PI * 2 + (reduced ? 0.2 : time * 0.6);
      const dist = cell * 0.56;
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * dist, Math.sin(angle) * dist, Math.max(1.8, cell * 0.035), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function beamSpan(seg: BeamSeg): number {
  return Math.hypot(seg.x2 - seg.x1, seg.y2 - seg.y1);
}

/** Reef sitting one step from the lamp or mirror that fired this segment. */
function adjacentReefBeam(def: PuzzleDef, seg: BeamSeg): boolean {
  if (!seg.reef || beamSpan(seg) > 1.45) return false;
  return def.rotators.some(
    (rotator) => Math.abs(rotator.x + 0.5 - seg.x1) < 0.2 && Math.abs(rotator.y + 0.5 - seg.y1) < 0.2,
  );
}

function drawChevrons(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  cell: number,
  time: number,
  color = "#7A3B00",
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < cell * 0.34) return;
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const spacing = Math.max(16, cell * 0.55);
  const shift = reducedMotion() ? spacing * 0.45 : (time * cell * 0.7) % spacing;
  const size = Math.max(4.5, cell * 0.12);
  ctx.fillStyle = color;
  for (let d = shift + size; d < len - size * 0.2; d += spacing) {
    const cx = x1 + ux * d;
    const cy = y1 + uy * d;
    ctx.beginPath();
    ctx.moveTo(cx + ux * size, cy + uy * size);
    ctx.lineTo(cx - ux * size * 0.55 + px * size * 0.72, cy - uy * size * 0.55 + py * size * 0.72);
    ctx.lineTo(cx - ux * size * 0.55 - px * size * 0.72, cy - uy * size * 0.55 - py * size * 0.72);
    ctx.closePath();
    ctx.fill();
  }
}

function drawSpark(ctx: CanvasRenderingContext2D, x: number, y: number, cell: number, time: number) {
  ctx.save();
  ctx.translate(x, y);
  if (!reducedMotion()) ctx.rotate(time * 2.2);
  ctx.fillStyle = "#FFF8E4";
  ctx.strokeStyle = "#FFD166";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2;
    const next = angle + Math.PI / 4;
    ctx.lineTo(Math.cos(angle) * cell * 0.11, Math.sin(angle) * cell * 0.11);
    ctx.lineTo(Math.cos(next) * cell * 0.035, Math.sin(next) * cell * 0.035);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2 - Math.PI / 2;
    const next = angle + Math.PI / 4;
    ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
    ctx.lineTo(Math.cos(next) * r * 0.28, Math.sin(next) * r * 0.28);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCallout(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  flip: boolean,
  alpha: number,
  canvasW: number,
) {
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = uiFont(400, 15, true);
  const width = ctx.measureText(text).width + 22;
  const height = 32;
  const left = Math.max(8, Math.min(canvasW - width - 8, x - width / 2));
  const top = flip ? y + 16 : y - 16 - height;
  ctx.fillStyle = INK;
  traceRoundRect(ctx, left + 3, top + 4, width, height, 12);
  ctx.fill();
  ctx.fillStyle = "#FFFDF6";
  traceRoundRect(ctx, left, top, width, height, 12);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  const tipX = Math.max(left + 16, Math.min(left + width - 16, x));
  ctx.beginPath();
  if (flip) {
    ctx.moveTo(tipX - 7, top + 1);
    ctx.lineTo(tipX, top - 8);
    ctx.lineTo(tipX + 7, top + 1);
  } else {
    ctx.moveTo(tipX - 7, top + height - 1);
    ctx.lineTo(tipX, top + height + 8);
    ctx.lineTo(tipX + 7, top + height - 1);
  }
  ctx.closePath();
  ctx.fillStyle = "#FFFDF6";
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#FFFDF6";
  ctx.fillRect(tipX - 6, flip ? top : top + height - 3, 12, 5);
  ctx.fillStyle = INK;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, left + width / 2, top + height / 2 + 0.5);
  ctx.restore();
}

function drawTapGlyph(ctx: CanvasRenderingContext2D, x: number, y: number, time: number, cell: number) {
  const bob = reducedMotion() ? 0 : Math.sin(time * 5.2) * Math.max(3, cell * 0.05);
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = "#FFFDF6";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(6, cell * 0.11), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-4, 8);
  ctx.lineTo(0, 13);
  ctx.lineTo(4, 8);
  ctx.stroke();
  ctx.restore();
}

function drawFloater(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, alpha: number) {
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = uiFont(800, 13);
  const width = ctx.measureText(text).width + 16;
  const height = 22;
  ctx.translate(x - width / 2, y - height / 2);
  ctx.fillStyle = INK;
  traceRoundRect(ctx, 2, 3, width, height, 11);
  ctx.fill();
  ctx.fillStyle = "#FFE38A";
  traceRoundRect(ctx, 0, 0, width, height, 11);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, width / 2, height / 2 + 0.5);
  ctx.restore();
}

function reefIsHit(model: SignalModel, x: number, y: number): boolean {
  const beams = model.eval?.beams;
  if (!beams) return false;
  return beams.some(
    (seg) => seg.reef && Math.abs(seg.x2 - (x + 0.5)) < 0.25 && Math.abs(seg.y2 - (y + 0.5)) < 0.25,
  );
}

function mirrorPoint(def: PuzzleDef, x: number, y: number): boolean {
  return def.rotators.some(
    (rotator) =>
      rotator.kind === "mirror" && Math.abs(rotator.x + 0.5 - x) < 0.2 && Math.abs(rotator.y + 0.5 - y) < 0.2,
  );
}

function nudgeOf(model: SignalModel, index: number): { x: number; scale: number } {
  if (model.nudge <= 0) return { x: 0, scale: 1 };
  const t = 1 - model.nudge / 0.25;
  const x = reducedMotion() ? 0 : Math.sin(t * Math.PI * 6 + index) * (1 - t) * 6;
  const scale = 1 + Math.sin(t * Math.PI) * (reducedMotion() ? 0.035 : 0.07);
  return { x, scale };
}

function drawMiniCompass(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = 0.42;
  ctx.strokeStyle = "#E6D7B8";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#F6C667";
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(2.2, 1.2);
  ctx.lineTo(-2.2, 1.2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(230, 215, 184, 0.85)";
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.lineTo(2, 1.2);
  ctx.lineTo(-2, 1.2);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 0.7;
  ctx.font = uiFont(700, 8);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#F6C667";
  ctx.fillText("N", 0, -11);
  ctx.restore();
}

function onboardAlpha(model: SignalModel): number {
  if (!model.onboard) return 0;
  const left = 8 - model.onboardAge;
  if (left >= 0.7) return 1;
  return Math.max(0, left / 0.7);
}

export function draw(model: SignalModel, ctx: CanvasRenderingContext2D, w: number, h: number) {
  const state = current(model);
  const def = state.board.def;
  const box = chartBox(
    w,
    h,
    def.w,
    def.h,
    model.chromeTop > 24 ? model.chromeTop : 158,
    model.chromeBottom > 24 ? model.chromeBottom : 112,
  );
  model.box = box;
  const reduced = reducedMotion();
  const ambient = reduced ? 0 : model.time;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#143450";
  ctx.fillRect(0, 0, w, h);
  const sea = ctx.createRadialGradient(w / 2, h * 0.46, 24, w / 2, h * 0.52, Math.max(w, h) * 0.72);
  sea.addColorStop(0, "#1E5678");
  sea.addColorStop(0.58, "#143450");
  sea.addColorStop(1, "#0E2438");
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.strokeStyle = "rgba(198, 224, 236, 0.16)";
  ctx.lineWidth = 1.25;
  for (let i = 0; i < 6; i++) {
    const base = h * 0.18 + i * (h * 0.11);
    ctx.beginPath();
    for (let x = 0; x <= w; x += 10) {
      const y = base + Math.sin(x * 0.018 + ambient * 0.65 + i * 1.3) * 3;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  if (def.name === "Foggy Strait") {
    ctx.fillStyle = "rgba(237,230,214,0.045)";
    for (let i = 0; i < 4; i++) ctx.fillRect(0, 90 + i * 78 + Math.sin(ambient + i) * 6, w, 28);
  }
  if (def.name === "Storm Sound") {
    ctx.strokeStyle = "rgba(214, 226, 236, 0.14)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 10; i++) {
      const x = ((i * 97 + ambient * 36) % (w + 40)) - 20;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x - 28, h);
      ctx.stroke();
    }
  }

  const kick =
    model.shake > 0 && !reduced
      ? {
          x: Math.sin(model.time * 58) * 3.6 * Math.min(1, model.shake / 0.18),
          y: Math.cos(model.time * 49) * 2.6 * Math.min(1, model.shake / 0.18),
        }
      : { x: 0, y: 0 };

  ctx.save();
  ctx.translate(kick.x, kick.y);
  ctx.strokeStyle = "rgba(226, 216, 196, 0.14)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= def.w; x++) {
    ctx.beginPath();
    ctx.moveTo(box.x + x * box.cell, box.y);
    ctx.lineTo(box.x + x * box.cell, box.y + def.h * box.cell);
    ctx.stroke();
  }
  for (let y = 0; y <= def.h; y++) {
    ctx.beginPath();
    ctx.moveTo(box.x, box.y + y * box.cell);
    ctx.lineTo(box.x + def.w * box.cell, box.y + y * box.cell);
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(226, 216, 196, 0.38)";
  ctx.font = uiFont(500, Math.max(9, Math.min(12, box.cell * 0.2)));
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  for (let x = 0; x < def.w; x++) {
    ctx.fillText(String.fromCharCode(65 + x), box.x + (x + 0.5) * box.cell, box.y - 4);
  }
  for (let y = 0; y < def.h; y++) {
    ctx.fillText(String(y + 1), Math.max(8, box.x - 8), box.y + (y + 0.62) * box.cell);
  }

  const corner = [
    { x: def.w - 1, y: 0 },
    { x: 0, y: 0 },
  ].find(
    (cell) =>
      !def.rotators.some((rotator) => rotator.x === cell.x && rotator.y === cell.y) &&
      !def.markers.some((marker) => marker.x === cell.x && marker.y === cell.y),
  );
  if (corner) {
    const at = cellCenter(box, corner.x + 0.5, corner.y + 0.5);
    drawMiniCompass(ctx, at.x, at.y);
  }

  const evalResult = model.eval;
  const grow = model.beamIn;
  if (evalResult) {
    ctx.save();
    ctx.lineCap = "round";
    const sparks: { x: number; y: number; key: string }[] = [];
    for (const seg of evalResult.beams) {
      const a = cellCenter(box, seg.x1, seg.y1);
      const b = cellCenter(box, seg.x2, seg.y2);
      const x2 = a.x + (b.x - a.x) * grow;
      const y2 = a.y + (b.y - a.y) * grow;
      const hot = adjacentReefBeam(def, seg);
      const danger = seg.reef;
      ctx.save();
      if (hot) {
        ctx.shadowColor = "rgba(255, 36, 28, 0.95)";
        ctx.shadowBlur = box.cell * 0.2;
      }
      ctx.strokeStyle = hot
        ? "rgba(255, 32, 24, 0.96)"
        : danger
          ? "rgba(255, 72, 56, 0.7)"
          : "rgba(255, 186, 46, 0.55)";
      ctx.lineWidth = box.cell * (hot ? 0.4 : danger ? 0.28 : 0.24);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = hot ? "#FFE8E4" : danger ? "#FFB0A6" : "#FFD15A";
      ctx.lineWidth = hot
        ? Math.max(5.5, box.cell * 0.18)
        : danger
          ? Math.max(3.4, box.cell * 0.12)
          : Math.max(2.5, box.cell * 0.08);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      if (hot) {
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = Math.max(2.4, box.cell * 0.07);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.restore();
      drawChevrons(
        ctx,
        a.x,
        a.y,
        x2,
        y2,
        box.cell,
        model.time,
        hot ? "#6E120E" : danger ? "#5C120E" : "#7A3B00",
      );
      if (grow > 0.72 && mirrorPoint(def, seg.x2, seg.y2)) {
        const key = `${seg.x2.toFixed(2)},${seg.y2.toFixed(2)}`;
        if (!sparks.some((spark) => spark.key === key)) sparks.push({ x: b.x, y: b.y, key });
      }
    }
    ctx.restore();

    def.rotators.forEach((rotator) => {
      if (rotator.kind === "mirror") return;
      const p = cellCenter(box, rotator.x + 0.5, rotator.y + 0.5);
      const flare = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, box.cell * 0.34);
      flare.addColorStop(0, "rgba(255, 246, 214, 0.95)");
      flare.addColorStop(0.35, "rgba(255, 209, 102, 0.38)");
      flare.addColorStop(1, "rgba(255, 209, 102, 0)");
      ctx.fillStyle = flare;
      ctx.beginPath();
      ctx.arc(p.x, p.y, box.cell * 0.34, 0, Math.PI * 2);
      ctx.fill();
    });
    for (const spark of sparks) drawSpark(ctx, spark.x, spark.y, box.cell, model.time);
  }

  def.markers.forEach((marker, index) => {
    const p = cellCenter(box, marker.x + 0.5, marker.y + 0.5);
    ctx.save();
    ctx.translate(p.x, p.y);
    if (marker.kind === "reef") drawReef(ctx, box.cell, reefIsHit(model, marker.x, marker.y), model.time, model.flash);
    else drawBoat(ctx, box.cell, !!evalResult?.lit[index], model.pops[index] ?? 0);
    ctx.restore();
  });

  const alpha = onboardAlpha(model);
  def.rotators.forEach((rotator, index) => {
    const p = cellCenter(box, rotator.x + 0.5, rotator.y + 0.5);
    let angle = pieceAngle(def, state.board.rots, index);
    if (model.spin && model.spin.index === index) {
      const u = 1 - (1 - model.spin.u) * (1 - model.spin.u);
      angle = model.spin.from + (model.spin.to - model.spin.from) * u;
    }
    const pressed = model.pressIndex === index && model.pressLife > 0;
    const nudge = nudgeOf(model, index);
    const showOnboard = alpha > 0 && index === 0;
    const breathe = state.moves === 0 && !state.solved && !showOnboard;
    ctx.save();
    ctx.translate(p.x + nudge.x, p.y);
    ctx.scale(nudge.scale, nudge.scale);
    if (model.nudge > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, box.cell * 0.64, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255, 210, 63, ${0.4 + (model.nudge / 0.25) * 0.55})`;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    if (showOnboard || breathe) {
      const pulse = reduced ? 0.6 : (Math.sin(model.time * (showOnboard ? 3.8 : 2.3)) + 1) / 2;
      ctx.beginPath();
      ctx.arc(0, 0, box.cell * (showOnboard ? 0.56 + pulse * 0.07 : 0.5 + pulse * 0.035), 0, Math.PI * 2);
      ctx.strokeStyle = showOnboard
        ? `rgba(255, 210, 63, ${0.45 + pulse * 0.5})`
        : `rgba(255, 210, 63, ${0.28 + pulse * 0.35})`;
      ctx.lineWidth = showOnboard ? 3 : 2;
      ctx.stroke();
    }
    if (pressed) ctx.scale(0.97, 0.97);
    if (rotator.kind === "mirror") drawMirror(ctx, box.cell, angle, pressed);
    else if (rotator.kind === "diagonal") drawLamp(ctx, box.cell, angle, pressed);
    else drawLighthouse(ctx, box.cell, angle, pressed);
    ctx.restore();
  });

  if (evalResult) {
    ctx.save();
    ctx.lineCap = "round";
    for (const seg of evalResult.beams) {
      if (!adjacentReefBeam(def, seg)) continue;
      const a = cellCenter(box, seg.x1, seg.y1);
      const b = cellCenter(box, seg.x2, seg.y2);
      const x2 = a.x + (b.x - a.x) * grow;
      const y2 = a.y + (b.y - a.y) * grow;
      const sx = a.x + (x2 - a.x) * 0.3;
      const sy = a.y + (y2 - a.y) * 0.3;
      const ex = a.x + (x2 - a.x) * 0.76;
      const ey = a.y + (y2 - a.y) * 0.76;
      ctx.strokeStyle = "rgba(255, 48, 36, 0.98)";
      ctx.lineWidth = Math.max(8, box.cell * 0.22);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = Math.max(3, box.cell * 0.08);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
    ctx.restore();
  }

  for (const ripple of model.ripples) {
    const life = ripple.kind === "water" ? 0.55 : 0.42;
    const t = ripple.age / life;
    if (t >= 1) continue;
    const radius = (ripple.kind === "water" ? 8 : 8) + t * (ripple.kind === "water" ? 42 : 26);
    ctx.beginPath();
    ctx.arc(ripple.x, ripple.y, radius, 0, Math.PI * 2);
    ctx.strokeStyle =
      ripple.kind === "water" ? `rgba(190, 236, 245, ${0.9 * (1 - t)})` : `rgba(255, 210, 63, ${0.9 * (1 - t)})`;
    ctx.lineWidth = 3;
    ctx.stroke();
    if (ripple.kind === "water") {
      ctx.beginPath();
      ctx.arc(ripple.x, ripple.y, Math.max(4, radius * 0.55), 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(232, 248, 252, ${0.7 * (1 - t)})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  for (const floater of model.floaters) {
    const at = cellCenter(box, floater.x, floater.y - floater.age * 0.55);
    drawFloater(ctx, at.x, at.y, floater.text, 1 - floater.age / 1.15);
  }

  for (const spark of model.sparkles) {
    const at = cellCenter(box, spark.x, spark.y);
    const fade = 1 - spark.age / 0.95;
    ctx.globalAlpha = Math.max(0, fade);
    drawStar(ctx, at.x, at.y, box.cell * 0.09 * (0.7 + fade), spark.age < 0.4 ? "#FFE38A" : "#3DDC97");
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  if (!state.solved && alpha > 0 && def.rotators[0]) {
    const p = cellCenter(box, def.rotators[0].x + 0.5, def.rotators[0].y + 0.5);
    const flip = p.y - (model.chromeTop || 0) < box.cell * 1.6;
    const anchorY = p.y + (flip ? box.cell * 0.42 : -box.cell * 0.62);
    drawTapGlyph(ctx, p.x, anchorY, model.time, box.cell);
    drawCallout(ctx, p.x, anchorY + (flip ? 10 : -10), "Tap to turn the beam", flip, alpha, w);
  }

  const mirrorIndex = def.rotators.findIndex((rotator) => rotator.kind === "mirror");
  if (!state.solved && model.mirrorTip && mirrorIndex >= 0 && !(alpha > 0 && mirrorIndex === 0)) {
    const rotator = def.rotators[mirrorIndex];
    const p = cellCenter(box, rotator.x + 0.5, rotator.y + 0.5);
    let flip = p.y - (model.chromeTop || 0) < box.cell * 1.6;
    if (alpha > 0 && mirrorIndex !== 0) {
      const first = def.rotators[0];
      if (Math.abs(first.x - rotator.x) + Math.abs(first.y - rotator.y) < 3) flip = !flip;
    }
    const anchorY = p.y + (flip ? box.cell * 0.48 : -box.cell * 0.48);
    drawCallout(ctx, p.x, anchorY, "Tap mirror to bounce beam", flip, 1, w);
  }
}
