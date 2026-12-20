import { sfx } from "@/lib/audio";
import { uiFont, motionScale } from "@/lib/canvas";
import { dailyIndex, utcDateKey } from "@/lib/daily";
import { SITE_URL } from "@/lib/site";
import {
  type EvalResult,
  type PuzzleDef,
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

export type SignalHud = {
  mode: SignalMode;
  name: string;
  blurb: string;
  progress: string;
  moves: number;
  par: number;
  boats: string;
  solved: boolean;
  stars: string;
  message: string;
  labels: string[];
  rank: string;
  blurbRank: string;
  share: string;
  showSummary: boolean;
  showShare: boolean;
  totalLabel: string;
  isLast: boolean;
};

type Box = { x: number; y: number; cell: number; cols: number; rows: number };

type Spin = { index: number; from: number; to: number; u: number };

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
};

function starCount(moves: number, par: number): number {
  if (moves <= par) return 3;
  if (moves <= par + 2) return 2;
  return 1;
}

function starString(moves: number, par: number): string {
  const count = starCount(moves, par);
  return `${"★".repeat(count)}${"☆".repeat(3 - count)}`;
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
  };
  sync(model);
  return model;
}

export function replaceSignal(model: SignalModel, mode: SignalMode) {
  Object.assign(model, createSignal(mode));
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

function rotatorLabel(def: PuzzleDef, index: number): string {
  const kind = def.rotators[index]?.kind;
  const same = def.rotators.filter((rotator) =>
    kind === "mirror" ? rotator.kind === "mirror" : rotator.kind !== "mirror",
  ).length;
  const ordinal =
    def.rotators.slice(0, index + 1).filter((rotator) =>
      kind === "mirror" ? rotator.kind === "mirror" : rotator.kind !== "mirror",
    ).length;
  const name = kind === "mirror" ? "Mirror buoy" : "Lighthouse";
  return same > 1 ? `${name} ${ordinal}` : name;
}

function totals(model: SignalModel) {
  const moves = model.boards.reduce((sum, state) => sum + state.moves, 0);
  const par = model.boards.reduce((sum, state) => sum + state.board.par, 0);
  return { moves, par };
}

export function snapshot(model: SignalModel): SignalHud {
  const state = current(model);
  const evalResult = model.eval;
  const { moves, par } = totals(model);
  const done = model.boards.every((board) => board.solved);
  const rank = nightRank(moves, par);
  const row = model.boards
    .map((board) => harbourEmoji(board.moves, board.board.par))
    .join("");
  const share = [
    `NIGHT SIGNAL #${model.day} · ${moves} moves (Par ${par})`,
    `🏮${row}`,
    rank.name,
    `${SITE_URL}/games/night-signal`,
  ].join("\n");
  return {
    mode: model.mode,
    name: state.board.def.name,
    blurb: state.board.def.blurb,
    progress: model.mode === "daily" ? `${model.index + 1} / ${model.boards.length}` : "Practice",
    moves: state.moves,
    par: state.board.par,
    boats: evalResult ? `${evalResult.boatsLit}/${evalResult.boatsTotal} boats` : "",
    solved: state.solved,
    stars: state.solved ? starString(state.moves, state.board.par) : "",
    message: model.messageLife > 0 ? model.message : "",
    labels: state.board.def.rotators.map((_, index) => rotatorLabel(state.board.def, index)),
    rank: done ? rank.name : "",
    blurbRank: done ? rank.blurb : "",
    share,
    showSummary: model.showSummary && done,
    showShare: model.showSummary && done,
    totalLabel: `${moves} moves · par ${par}`,
    isLast: model.index + 1 >= model.boards.length,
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

export function rotate(model: SignalModel, index: number) {
  const state = current(model);
  if (state.solved || model.showSummary) return;
  const rotator = state.board.def.rotators[index];
  if (!rotator) return;
  sfx.unlock();
  const before = model.eval?.boatsLit ?? 0;
  const beforeReef = model.eval?.reefsHit ?? 0;
  const from = pieceAngle(state.board.def, state.board.rots, index);
  state.board.rots[index] = (state.board.rots[index] + 1) % modOf(rotator.kind);
  state.moves += 1;
  const sweep = rotator.kind === "diagonal" ? Math.PI / 4 : Math.PI / 2;
  model.spin = { index, from, to: from + sweep, u: 0 };
  model.beamIn = 0;
  sync(model);
  const after = model.eval?.boatsLit ?? 0;
  const reefs = model.eval?.reefsHit ?? 0;
  if (reefs > 0 && reefs >= beforeReef) {
    model.flash = 1;
    model.message = "Reef — swing the beam clear";
    model.messageLife = 0.9;
    sfx.foghorn();
  } else if (state.solved) {
    model.message = "Harbour clear.";
    model.messageLife = 1.4;
    sfx.boat();
    sfx.chime(96);
    if (model.boards.every((board) => board.solved)) {
      model.showSummary = true;
      const { moves } = totals(model);
      const key = model.mode === "daily" ? `playdrop-signal-${model.dateKey}` : "playdrop-signal-practice";
      if (model.best === 0 || moves < model.best) {
        model.best = moves;
        writeNumber(key, moves);
      }
    }
  } else if (after > before) {
    sfx.boat();
  } else {
    sfx.click();
  }
  model.hudDirty = true;
}

export function resetHarbour(model: SignalModel) {
  const state = current(model);
  state.board.rots = state.board.initial.slice();
  state.moves = 0;
  state.solved = false;
  model.showSummary = false;
  model.spin = null;
  model.beamIn = 1;
  model.message = "";
  sync(model);
  model.hudDirty = true;
  sfx.click();
}

export function nextHarbour(model: SignalModel) {
  if (model.index + 1 < model.boards.length) {
    model.index += 1;
    model.showSummary = false;
    model.spin = null;
    model.beamIn = 1;
    sync(model);
    model.hudDirty = true;
    return;
  }
  if (model.boards.every((board) => board.solved)) {
    model.showSummary = true;
    model.hudDirty = true;
  }
}

export function tick(model: SignalModel, dt: number) {
  const step = dt * (motionScale() > 1 ? 3 : 1);
  model.time += dt;
  model.flash = Math.max(0, model.flash - dt * 1.4);
  model.beamIn = Math.min(1, model.beamIn + step / 0.18);
  if (model.spin) {
    model.spin.u = Math.min(1, model.spin.u + step / 0.16);
    if (model.spin.u >= 1) model.spin = null;
  }
  if (model.messageLife > 0) {
    model.messageLife -= dt;
    if (model.messageLife <= 0) model.hudDirty = true;
  }
}

export function pointerAt(model: SignalModel, sx: number, sy: number) {
  const box = model.box;
  if (!box) return;
  const state = current(model);
  let best = -1;
  let bestD = 0.72;
  state.board.def.rotators.forEach((rotator, index) => {
    const d = Math.hypot(rotator.x + 0.5 - (sx - box.x) / box.cell, rotator.y + 0.5 - (sy - box.y) / box.cell);
    if (d < bestD) {
      bestD = d;
      best = index;
    }
  });
  if (best >= 0) rotate(model, best);
}

function chartBox(w: number, h: number, cols: number, rows: number): Box {
  const top = 132;
  const bottom = 108;
  const side = 18;
  const cell = Math.max(18, Math.min((w - side * 2) / cols, (h - top - bottom) / rows));
  const gridW = cell * cols;
  const gridH = cell * rows;
  return {
    x: (w - gridW) / 2,
    y: top + Math.max(0, (h - top - bottom - gridH) / 2),
    cell,
    cols,
    rows,
  };
}

function cellCenter(box: Box, x: number, y: number) {
  return { x: box.x + x * box.cell, y: box.y + y * box.cell };
}

export function draw(model: SignalModel, ctx: CanvasRenderingContext2D, w: number, h: number) {
  const state = current(model);
  const def = state.board.def;
  const box = chartBox(w, h, def.w, def.h);
  model.box = box;
  ctx.fillStyle = "#0B1724";
  ctx.fillRect(0, 0, w, h);
  const glow = ctx.createRadialGradient(w / 2, h * 0.45, 20, w / 2, h * 0.5, w * 0.65);
  glow.addColorStop(0, "#15283A");
  glow.addColorStop(1, "#0B1724");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  if (def.name === "Foggy Strait") {
    ctx.fillStyle = "rgba(237,230,214,0.04)";
    for (let i = 0; i < 4; i++) ctx.fillRect(0, 80 + i * 70 + Math.sin(model.time + i) * 6, w, 26);
  }
  if (def.name === "Storm Sound") {
    ctx.strokeStyle = "rgba(237,230,214,0.08)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 10; i++) {
      const x = ((i * 97 + model.time * 40) % (w + 40)) - 20;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x - 30, h);
      ctx.stroke();
    }
  }

  ctx.strokeStyle = "rgba(237,230,214,0.14)";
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
  ctx.fillStyle = "rgba(237,230,214,0.45)";
  ctx.font = uiFont(500, Math.max(10, box.cell * 0.22));
  ctx.textAlign = "center";
  for (let x = 0; x < def.w; x++) {
    ctx.fillText(String.fromCharCode(65 + x), box.x + (x + 0.5) * box.cell, box.y - 8);
  }
  ctx.textAlign = "right";
  for (let y = 0; y < def.h; y++) {
    ctx.fillText(String(y + 1), box.x - 6, box.y + (y + 0.62) * box.cell);
  }

  const evalResult = model.eval;
  if (evalResult) {
    const grow = model.beamIn;
    ctx.save();
    ctx.lineCap = "round";
    for (const seg of evalResult.beams) {
      const a = cellCenter(box, seg.x1, seg.y1);
      const b = cellCenter(box, seg.x2, seg.y2);
      const x2 = a.x + (b.x - a.x) * grow;
      const y2 = a.y + (b.y - a.y) * grow;
      ctx.strokeStyle = seg.reef ? "rgba(242,109,91,0.28)" : "rgba(246,198,103,0.2)";
      ctx.lineWidth = box.cell * 0.42;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.strokeStyle = seg.reef ? "#F26D5B" : "#F6C667";
      ctx.lineWidth = Math.max(2, box.cell * 0.07);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  def.markers.forEach((marker, index) => {
    const p = cellCenter(box, marker.x + 0.5, marker.y + 0.5);
    if (marker.kind === "reef") {
      const hit = model.flash > 0 && evalResult?.beams.some((seg) => seg.reef && Math.abs(seg.x2 - (marker.x + 0.5)) < 0.2 && Math.abs(seg.y2 - (marker.y + 0.5)) < 0.2);
      ctx.fillStyle = hit ? "#F26D5B" : "#7A3E36";
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - box.cell * 0.28);
      ctx.lineTo(p.x + box.cell * 0.26, p.y + box.cell * 0.18);
      ctx.lineTo(p.x - box.cell * 0.22, p.y + box.cell * 0.2);
      ctx.closePath();
      ctx.fill();
      return;
    }
    const lit = !!evalResult?.lit[index];
    ctx.fillStyle = lit ? "#5EEAD4" : "#EDE6D6";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + box.cell * 0.08, box.cell * 0.22, box.cell * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#EDE6D6";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y + box.cell * 0.06);
    ctx.lineTo(p.x, p.y - box.cell * 0.22);
    ctx.lineTo(p.x + box.cell * 0.16, p.y - box.cell * 0.08);
    ctx.stroke();
  });

  def.rotators.forEach((rotator, index) => {
    const p = cellCenter(box, rotator.x + 0.5, rotator.y + 0.5);
    let angle = pieceAngle(def, state.board.rots, index);
    if (model.spin && model.spin.index === index) {
      const u = 1 - (1 - model.spin.u) * (1 - model.spin.u);
      angle = model.spin.from + (model.spin.to - model.spin.from) * u;
    }
    if (rotator.kind === "mirror") {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(angle);
      ctx.strokeStyle = "#5EEAD4";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, box.cell * 0.22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#EDE6D6";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-box.cell * 0.18, 0);
      ctx.lineTo(box.cell * 0.18, 0);
      ctx.stroke();
      ctx.restore();
      const pulse = (model.time + index) % 2.6;
      ctx.strokeStyle = `rgba(94,234,212,${0.35 * (1 - pulse / 2.6)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, box.cell * (0.2 + pulse * 0.18), 0, Math.PI * 2);
      ctx.stroke();
      return;
    }
    ctx.fillStyle = "#EDE6D6";
    ctx.fillRect(p.x - box.cell * 0.08, p.y - box.cell * 0.02, box.cell * 0.16, box.cell * 0.32);
    ctx.save();
    ctx.translate(p.x, p.y - box.cell * 0.02);
    ctx.rotate(angle);
    ctx.fillStyle = "#F6C667";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(box.cell * 0.16, -box.cell * 0.08);
    ctx.lineTo(box.cell * 0.16, box.cell * 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    const pulse = (model.time * 0.8 + index) % 2.4;
    ctx.strokeStyle = `rgba(94,234,212,${0.45 * (1 - pulse / 2.4)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, box.cell * (0.28 + pulse * 0.22), 0, Math.PI * 2);
    ctx.stroke();
  });

  ctx.fillStyle = "rgba(237,230,214,0.8)";
  ctx.font = uiFont(600, 12);
  ctx.textAlign = "left";
  ctx.fillText("N", 16, h - 78);
}
