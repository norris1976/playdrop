import { sfx } from "@/lib/audio";
import { uiFont } from "@/lib/canvas";
import { dailyIndex, hashSeed, utcDateKey } from "@/lib/daily";
import { SITE_URL } from "@/lib/site";
import {
  LAUNCH_X,
  LAUNCH_Y,
  MAX_ANGLE,
  MAX_PULL,
  MIN_ANGLE,
  MIN_PULL,
  PX_PER_METER,
  SHORE_X,
  STEP_DT,
  applyTargetBoost,
  anglePowerToVelocity,
  createLake,
  formatWind,
  predictEntry,
  previewLaunch,
  pullToVelocity,
  rankFor,
  scoreRun,
  stepStone,
  type LakeTarget,
  type LaunchPreview,
  type SkipQuality,
  type Stone,
} from "@/lib/skim-physics";
import { recordDailyCompletion } from "@/lib/progress";
import { readNumber, writeNumber } from "@/lib/storage";

export type SkimMode = "daily" | "practice";

const INK = "#1B1530";
const BUTTER = "#FFF3D6";
const LEMON = "#FFD23F";
const MINT = "#3DDC97";
const DROP = "#FF4D8D";
const SKY = "#4CC9F0";
const SUNSET = "#FFB36B";
const WATER = "#148C8C";
const DEEP = "#0B5E66";
const WOOD = "#E2A45A";
const WOOD_DARK = "#A86B3C";
const SETTLE_HOLD = 2.6;
const SETTLE_GRACE = 0.35;
const CARD_FADE = 0.15;

type Target = LakeTarget & { hit: boolean; anim: number };

type ThrowRecord = {
  skips: number;
  perfects: number;
  goods: number;
  meters: number;
  points: number;
  qualities: SkipQuality[];
  targetHit: boolean;
};

export type ThrowSummary = {
  stoneIndex: number;
  totalStones: number;
  skips: number;
  meters: number;
  points: number;
  perfects: number;
  targetsHit: number;
  isNewBest: boolean;
};

type Drop = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  r: number;
  g: number;
  bubble: boolean;
};

type Ripple = { x: number; age: number; tone: "skip" | "perfect" | "plunk" };
type Floater = { x: number; y: number; text: string; life: number; max: number; color: string; size: number };
type Burst = { x: number; y: number; age: number };

type Flight = {
  stone: Stone;
  acc: number;
  alive: boolean;
  committed: boolean;
  locked: boolean;
  queued: SkipQuality;
  perfects: number;
  goods: number;
  combo: number;
  targetPoints: number;
  qualities: SkipQuality[];
  targetHit: boolean;
  targetsHit: number;
  spin: number;
  gold: number;
  hitstop: number;
  sink: number;
  trail: { x: number; y: number }[];
};

type Point = { x: number; y: number };

export type SkimHud = {
  mode: SkimMode;
  phase: "aim" | "flight" | "settle" | "results";
  stone: number;
  stoneAria: string;
  completed: number;
  scoreLabel: string;
  scoreAria: string;
  windLabel: string;
  windAria: string;
  rank: string;
  blurb: string;
  share: string;
  bestLabel: string;
  totalLabel: string;
  lines: string[];
};

export type SkimModel = {
  mode: SkimMode;
  dateKey: string;
  day: number;
  wind: number;
  targets: Target[];
  throws: ThrowRecord[];
  phase: SkimHud["phase"];
  dragging: boolean;
  anchor: Point | null;
  pointer: Point | null;
  keyAim: { angle: number; power: number } | null;
  flight: Flight | null;
  ripples: Ripple[];
  drops: Drop[];
  floaters: Floater[];
  bursts: Burst[];
  time: number;
  frameDt: number;
  best: number;
  bestMeters: number;
  settle: number;
  settleElapsed: number;
  summary: ThrowSummary | null;
  introduced: boolean;
  tappedOnce: boolean;
  hudDirty: boolean;
  cam: number;
  zoom: number;
  viewReady: boolean;
  shake: number;
  reduced: boolean;
};

const ARC_COLOR = { flat: MINT, play: LEMON, steep: DROP } as const;

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function prefersReduced() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function freshTargets(seed: number): { wind: number; targets: Target[] } {
  const lake = createLake(seed);
  return {
    wind: lake.wind,
    targets: lake.targets.map((target) => ({ ...target, hit: false, anim: 0 })),
  };
}

export function createSkim(mode: SkimMode = "daily"): SkimModel {
  const dateKey = utcDateKey();
  const seed =
    mode === "daily"
      ? hashSeed(`skim:${dateKey}`)
      : hashSeed(`skim:practice:${Date.now()}:${Math.random()}`);
  const lake = freshTargets(seed);
  const bestKey = mode === "daily" ? `playdrop-skim-${dateKey}` : "playdrop-skim-practice";
  return {
    mode,
    dateKey,
    day: Math.max(1, dailyIndex(dateKey)),
    wind: lake.wind,
    targets: lake.targets,
    throws: [],
    phase: "aim",
    dragging: false,
    anchor: null,
    pointer: null,
    keyAim: null,
    flight: null,
    ripples: [],
    drops: [],
    floaters: [],
    bursts: [],
    time: 0,
    frameDt: 0.016,
    best: readNumber(bestKey) ?? 0,
    bestMeters: 0,
    settle: 0,
    settleElapsed: 0,
    summary: null,
    introduced: false,
    tappedOnce: false,
    hudDirty: true,
    cam: 0,
    zoom: 1,
    viewReady: false,
    shake: 0,
    reduced: false,
  };
}

export function replaceSkim(model: SkimModel, mode: SkimMode) {
  const introduced = model.introduced;
  const tappedOnce = model.tappedOnce;
  Object.assign(model, createSkim(mode));
  model.introduced = introduced;
  model.tappedOnce = tappedOnce;
  model.hudDirty = true;
}

function totalPoints(model: SkimModel) {
  return model.throws.reduce((sum, item) => sum + item.points, 0);
}

function stoneLine(item: ThrowRecord) {
  const perfects = item.qualities.filter((quality) => quality === "perfect").length;
  const marks =
    item.skips > 8
      ? `${item.skips}×${perfects > 0 ? ` ${perfects}✨` : ""}`
      : item.qualities.map((quality) => (quality === "perfect" ? "✨" : "〰️")).join("");
  const goal = item.targetHit ? "🎯" : "";
  const body = item.skips > 0 ? `${marks}${goal}` : "💧";
  const skips = `${item.skips} skip${item.skips === 1 ? "" : "s"}`;
  return `🪨 ${body} (${skips} · ${Math.round(item.meters)}m)`;
}

function shareText(model: SkimModel) {
  const lines = model.throws.map(stoneLine);
  const url = `${SITE_URL}/games/skim`;
  if (model.mode === "practice") {
    const last = model.throws[model.throws.length - 1];
    return [`SKIM practice · ${(last?.points ?? 0).toLocaleString("en-US")} pts`, ...lines.slice(-1), url]
      .filter((line) => line.length > 0)
      .join("\n");
  }
  const total = totalPoints(model);
  return [
    `SKIM #${model.day} · ${total.toLocaleString("en-US")} pts`,
    ...lines,
    `🏆 ${rankFor(total).name}`,
    url,
  ].join("\n");
}

function stoneNumber(model: SkimModel) {
  if (model.phase === "results") return 3;
  if (model.phase === "settle") return clamp(model.throws.length, 1, 3);
  return clamp(model.throws.length + 1, 1, 3);
}

export function snapshot(model: SkimModel): SkimHud {
  const total = totalPoints(model);
  const finished = model.phase === "results";
  const rank = rankFor(total);
  const last = model.throws[model.throws.length - 1];
  const practiceScore = last ? last.points : model.best;
  const score = model.mode === "daily" ? total : practiceScore;
  const wind = model.wind;
  return {
    mode: model.mode,
    phase: model.phase,
    stone: stoneNumber(model),
    stoneAria: `Stone ${stoneNumber(model)} of 3`,
    completed: model.throws.length,
    scoreLabel: score.toLocaleString("en-US"),
    scoreAria: `${score.toLocaleString("en-US")} points`,
    windLabel: formatWind(wind),
    windAria: wind === 0 ? "Calm wind" : wind > 0 ? `Tailwind ${wind}` : `Headwind ${-wind}`,
    rank: finished ? rank.name : "",
    blurb: finished ? rank.blurb : "",
    share: shareText(model),
    bestLabel: `Best ${model.best.toLocaleString("en-US")}`,
    totalLabel: `${total.toLocaleString("en-US")} pts`,
    lines: model.throws.map(stoneLine),
  };
}

function dragVector(model: SkimModel): Point | null {
  if (model.dragging && model.anchor && model.pointer) {
    return { x: model.pointer.x - model.anchor.x, y: model.pointer.y - model.anchor.y };
  }
  return null;
}

function keyVector(aim: { angle: number; power: number }): Point {
  const dist = MIN_PULL + aim.power * (MAX_PULL - MIN_PULL);
  return { x: -Math.cos(aim.angle) * dist, y: Math.sin(aim.angle) * dist };
}

function shownPull(model: SkimModel): Point | null {
  const drag = dragVector(model);
  if (drag) return drag;
  if (model.phase === "aim" && model.keyAim && !model.dragging) return keyVector(model.keyAim);
  return null;
}

function aimVelocity(model: SkimModel) {
  const drag = dragVector(model);
  if (drag) {
    if (Math.hypot(drag.x, drag.y) < MIN_PULL) return null;
    return pullToVelocity(drag.x, drag.y);
  }
  if (model.phase === "aim" && model.keyAim) {
    const angle = clamp(model.keyAim.angle, MIN_ANGLE, MAX_ANGLE);
    return anglePowerToVelocity(angle, model.keyAim.power);
  }
  return null;
}

function resetTargets(model: SkimModel) {
  for (const target of model.targets) {
    target.hit = false;
    target.anim = 0;
  }
}

function beginFlight(model: SkimModel, velocity: { vx: number; vy: number }) {
  if (model.phase !== "aim") return;
  model.introduced = true;
  model.dragging = false;
  model.anchor = null;
  model.pointer = null;
  model.flight = {
    stone: { x: LAUNCH_X, y: LAUNCH_Y, vx: velocity.vx, vy: velocity.vy, skips: 0 },
    acc: 0,
    alive: true,
    committed: false,
    locked: false,
    queued: "auto",
    perfects: 0,
    goods: 0,
    combo: 1,
    targetPoints: 0,
    qualities: [],
    targetHit: false,
    targetsHit: 0,
    spin: 0,
    gold: 0,
    hitstop: 0,
    sink: 0,
    trail: [{ x: LAUNCH_X, y: LAUNCH_Y }],
  };
  model.phase = "flight";
  model.summary = null;
  model.hudDirty = true;
  sfx.thwip();
}

function finishDaily(model: SkimModel) {
  model.phase = "results";
  model.summary = null;
  const total = totalPoints(model);
  if (total >= model.best) {
    model.best = total;
    writeNumber(`playdrop-skim-${model.dateKey}`, total);
  }
  recordDailyCompletion("skim", model.dateKey);
  model.hudDirty = true;
}

function commitThrow(model: SkimModel) {
  const flight = model.flight;
  if (!flight || flight.committed) return;
  flight.committed = true;
  const meters = Math.max(0, flight.stone.x) / PX_PER_METER;
  const scored = scoreRun({
    skips: flight.stone.skips,
    perfects: flight.perfects,
    goods: flight.goods,
    meters,
    targetPoints: flight.targetPoints,
  });
  const record: ThrowRecord = {
    skips: flight.stone.skips,
    perfects: flight.perfects,
    goods: flight.goods,
    meters,
    points: scored.points,
    qualities: flight.qualities.slice(),
    targetHit: flight.targetHit,
  };
  const priorBest = model.throws.reduce((best, item) => Math.max(best, item.points), 0);
  const isNewBest = model.throws.length > 0 && record.points > priorBest;
  model.throws.push(record);
  model.bestMeters = Math.max(model.bestMeters, meters);
  model.summary = {
    stoneIndex: model.throws.length,
    totalStones: model.mode === "daily" ? 3 : 0,
    skips: record.skips,
    meters,
    points: record.points,
    perfects: record.perfects,
    targetsHit: flight.targetsHit,
    isNewBest,
  };
  if (model.mode === "practice" && record.points >= model.best) {
    model.best = record.points;
    writeNumber("playdrop-skim-practice", record.points);
  }
  model.phase = "settle";
  model.settle = SETTLE_HOLD;
  model.settleElapsed = 0;
  model.hudDirty = true;
}

function finishSettle(model: SkimModel) {
  if (model.phase !== "settle") return;
  if (model.mode === "daily" && model.throws.length >= 3) finishDaily(model);
  else {
    model.phase = "aim";
    model.flight = null;
    model.summary = null;
    resetTargets(model);
    model.hudDirty = true;
  }
}

function skipSettle(model: SkimModel) {
  if (model.phase !== "settle" || model.settleElapsed < SETTLE_GRACE) return;
  finishSettle(model);
}

function pushFloater(model: SkimModel, floater: Floater) {
  model.floaters.push(floater);
  if (model.floaters.length > 12) model.floaters.shift();
}

function pushDrop(model: SkimModel, drop: Drop) {
  model.drops.push(drop);
  if (model.drops.length > 96) model.drops.splice(0, model.drops.length - 96);
}

function spawnFan(model: SkimModel, x: number, color: string, count: number, speed: number) {
  for (let i = 0; i < count; i++) {
    const dir = -Math.PI / 2 + (Math.random() - 0.5) * 2.1;
    const mag = speed * (0.45 + Math.random());
    pushDrop(model, {
      x: x + (Math.random() - 0.5) * 8,
      y: -1,
      vx: Math.cos(dir) * mag,
      vy: Math.sin(dir) * mag,
      life: 0.42 + Math.random() * 0.28,
      max: 0.7,
      color,
      r: 1.8 + Math.random() * 2.2,
      g: 1280,
      bubble: false,
    });
  }
}

function onSkip(model: SkimModel, x: number, skip: number, quality: SkipQuality) {
  const flight = model.flight;
  if (!flight) return;
  if (quality === "perfect") {
    flight.combo = Math.min(4, flight.combo + 1);
    flight.perfects += 1;
    flight.gold = 0.75;
    if (!model.reduced) {
      flight.hitstop = 0.025;
      model.shake = 3;
    }
    model.bursts.push({ x, y: 0, age: 0 });
  } else if (quality === "good") {
    flight.goods += 1;
  } else {
    flight.combo = 1;
  }
  flight.qualities.push(quality);

  for (const target of model.targets) {
    if (target.hit || Math.abs(target.x - x) > target.r) continue;
    target.hit = true;
    target.anim = 0.001;
    flight.targetHit = true;
    flight.targetsHit += 1;
    const awarded = target.points * flight.combo;
    flight.targetPoints += awarded;
    applyTargetBoost(flight.stone, target.kind, quality);
    rewardTarget(model, target, awarded);
  }

  const label =
    quality === "perfect" ? `${flight.combo}× PERFECT!` : quality === "good" ? `${flight.combo}× GOOD!` : "1×";
  const color = quality === "perfect" ? LEMON : quality === "good" ? MINT : BUTTER;
  pushFloater(model, {
    x,
    y: -24,
    text: label,
    life: 0.95,
    max: 0.95,
    color,
    size: quality === "auto" ? 15 : 18,
  });
  model.ripples.push({ x, age: 0, tone: quality === "perfect" ? "perfect" : "skip" });
  const drops = model.reduced ? 6 : quality === "perfect" ? 16 : 12;
  spawnFan(model, x, quality === "perfect" ? LEMON : BUTTER, drops, quality === "perfect" ? 280 : 210);
  sfx.plip(skip, quality);
}

function rewardTarget(model: SkimModel, target: Target, awarded: number) {
  const name = target.kind.toUpperCase();
  const color = target.kind === "lily" ? MINT : target.kind === "buoy" ? DROP : LEMON;
  pushFloater(model, {
    x: target.x,
    y: -52,
    text: `${name} +${awarded}!`,
    life: 1.05,
    max: 1.05,
    color,
    size: 16,
  });
  if (target.kind === "buoy") sfx.buoy();
  if (target.kind === "lily") {
    sfx.lily();
    for (let i = 0; i < (model.reduced ? 4 : 8); i++) {
      pushDrop(model, {
        x: target.x + (Math.random() - 0.5) * 36,
        y: -4,
        vx: (Math.random() - 0.5) * 140,
        vy: -40 - Math.random() * 120,
        life: 0.7,
        max: 0.7,
        color: i % 2 === 0 ? DROP : "#FF8AB4",
        r: 2.4,
        g: 420,
        bubble: false,
      });
    }
  }
  if (target.kind === "duck") sfx.duck();
  if (target.kind === "gust") sfx.gust();
}

function onPlunk(model: SkimModel, x: number) {
  model.ripples.push({ x, age: 0, tone: "plunk" });
  spawnFan(model, x, SKY, model.reduced ? 6 : 12, 240);
  for (let i = 0; i < (model.reduced ? 3 : 7); i++) {
    pushDrop(model, {
      x: x + (Math.random() - 0.5) * 14,
      y: 6 + Math.random() * 10,
      vx: (Math.random() - 0.5) * 24,
      vy: -18 - Math.random() * 28,
      life: 0.8 + Math.random() * 0.3,
      max: 1.1,
      color: "rgba(127, 222, 224, 0.9)",
      r: 2 + Math.random() * 2.5,
      g: -60,
      bubble: true,
    });
  }
  sfx.plunk();
  commitThrow(model);
}

function cancelPull(model: SkimModel) {
  model.dragging = false;
  model.anchor = null;
  model.pointer = null;
  model.keyAim = null;
  model.hudDirty = true;
}

export function registerTap(model: SkimModel) {
  const flight = model.flight;
  if (model.phase !== "flight" || !flight?.alive || flight.locked) return;
  const predicted = predictEntry(flight.stone, model.wind);
  if (!predicted || flight.stone.vy <= 0 || predicted.t > 0.45) return;
  flight.locked = true;
  model.tappedOnce = true;
  if (predicted.t > 0.18) {
    flight.queued = "auto";
    pushFloater(model, {
      x: predicted.x,
      y: -16,
      text: "EARLY",
      life: 0.42,
      max: 0.42,
      color: "#C9C1D4",
      size: 12,
    });
    sfx.click();
    return;
  }
  flight.queued = predicted.t <= 0.095 ? "perfect" : "good";
}

export function tick(model: SkimModel, dt: number) {
  const step = Math.min(0.05, Math.max(0, dt));
  model.frameDt = step;
  model.time += step;
  model.reduced = prefersReduced();
  if (model.reduced) model.shake = 0;
  else model.shake = Math.max(0, model.shake - step * 22);

  for (const target of model.targets) {
    if (target.hit && target.anim < 1) target.anim = Math.min(1, target.anim + step * 1.35);
  }
  model.ripples = model.ripples.filter((ripple) => {
    ripple.age += step;
    return ripple.age < 1.2;
  });
  model.drops = model.drops.filter((drop) => {
    drop.vy += drop.g * step;
    drop.x += drop.vx * step;
    drop.y += drop.vy * step;
    drop.life -= step;
    if (drop.life <= 0) return false;
    return drop.bubble ? drop.y > -6 : drop.y < 36;
  });
  model.floaters = model.floaters.filter((floater) => {
    floater.y -= 26 * step;
    floater.life -= step;
    return floater.life > 0;
  });
  model.bursts = model.bursts.filter((burst) => {
    burst.age += step;
    return burst.age < 0.42;
  });

  const flight = model.flight;
  if (flight?.alive) {
    if (flight.gold > 0) flight.gold = Math.max(0, flight.gold - step);
    if (flight.hitstop > 0) {
      flight.hitstop = Math.max(0, flight.hitstop - step);
    } else {
      flight.spin += flight.stone.vx * step * 0.012;
      flight.acc += step;
      let guard = 0;
      while (flight.alive && flight.acc >= STEP_DT && guard < 8) {
        flight.acc -= STEP_DT;
        guard += 1;
        const quality = flight.locked ? flight.queued : "auto";
        const impact = stepStone(flight.stone, STEP_DT, model.wind, quality);
        if (!impact) continue;
        flight.locked = false;
        flight.queued = "auto";
        if (impact.kind === "plunk") {
          flight.alive = false;
          flight.stone.y = 0;
          onPlunk(model, impact.x);
          break;
        }
        onSkip(model, impact.x, impact.skip, quality);
        if (flight.hitstop > 0) break;
      }
    }
    if (flight.alive) {
      const last = flight.trail[flight.trail.length - 1];
      if (!last || Math.hypot(flight.stone.x - last.x, flight.stone.y - last.y) > 6) {
        flight.trail.push({ x: flight.stone.x, y: flight.stone.y });
        if (flight.trail.length > 18) flight.trail.shift();
      }
    }
  } else if (flight && model.phase === "settle") {
    flight.sink += step;
  }

  if (model.phase === "settle") {
    model.settleElapsed += step;
    model.settle = Math.max(0, model.settle - step);
    if (model.settle <= 0) finishSettle(model);
  }
}

export function pointerDown(
  model: SkimModel,
  canvas: HTMLCanvasElement,
  clientX: number,
  clientY: number,
  button: number,
) {
  model.introduced = true;
  if (button === 2) {
    if (model.phase === "aim") cancelPull(model);
    return;
  }
  if (button !== 0) return;
  sfx.unlock();
  if (model.phase === "settle") {
    skipSettle(model);
    return;
  }
  if (model.phase === "flight") {
    registerTap(model);
    return;
  }
  if (model.phase !== "aim") return;
  const rect = canvas.getBoundingClientRect();
  model.dragging = true;
  model.anchor = { x: clientX - rect.left, y: clientY - rect.top };
  model.pointer = { x: model.anchor.x, y: model.anchor.y };
  model.hudDirty = true;
}

export function pointerMove(
  model: SkimModel,
  canvas: HTMLCanvasElement,
  clientX: number,
  clientY: number,
) {
  if (!model.dragging) return;
  const rect = canvas.getBoundingClientRect();
  model.pointer = { x: clientX - rect.left, y: clientY - rect.top };
}

/** A cancelled pointer (browser gesture) must not spend a stone. */
export function pointerCancel(model: SkimModel) {
  if (!model.dragging) return;
  model.dragging = false;
  model.anchor = null;
  model.pointer = null;
  model.hudDirty = true;
}

export function pointerUp(model: SkimModel) {
  if (!model.dragging) return;
  const drag = dragVector(model);
  model.dragging = false;
  model.anchor = null;
  model.pointer = null;
  if (!drag || Math.hypot(drag.x, drag.y) < MIN_PULL) {
    model.hudDirty = true;
    return;
  }
  const velocity = pullToVelocity(drag.x, drag.y);
  model.keyAim = null;
  if (!velocity) return;
  beginFlight(model, velocity);
}

export function onKeyDown(model: SkimModel, event: KeyboardEvent) {
  const confirm = event.code === "Space" || event.code === "Enter";
  if (confirm) {
    const target = event.target;
    const interactive = target instanceof Element && target.closest("button, a, input, textarea, select");
    // Settle sits over the mode buttons. Space must dismiss the card, not click them or scroll the page.
    if (model.phase === "settle" || !interactive) event.preventDefault();
  }
  if (model.phase === "settle") {
    if (confirm && !event.repeat) skipSettle(model);
    return;
  }
  if (model.phase === "results") return;
  if (event.code.startsWith("Arrow")) {
    event.preventDefault();
    if (model.phase !== "aim") return;
    sfx.unlock();
    model.introduced = true;
    if (!model.keyAim) model.keyAim = { angle: (16 * Math.PI) / 180, power: 0.8 };
    model.dragging = false;
    model.anchor = null;
    model.pointer = null;
    if (event.code === "ArrowUp") model.keyAim.angle = Math.min(MAX_ANGLE, model.keyAim.angle + 0.04);
    if (event.code === "ArrowDown") model.keyAim.angle = Math.max(MIN_ANGLE, model.keyAim.angle - 0.04);
    if (event.code === "ArrowRight") model.keyAim.power = Math.min(1, model.keyAim.power + 0.05);
    if (event.code === "ArrowLeft") model.keyAim.power = Math.max(0.2, model.keyAim.power - 0.05);
    model.hudDirty = true;
    return;
  }
  if (event.code === "Space" || event.code === "Enter") {
    event.preventDefault();
    if (event.repeat) return;
    sfx.unlock();
    if (model.phase === "flight") {
      registerTap(model);
      return;
    }
    if (model.phase === "aim" && !model.dragging) {
      model.introduced = true;
      if (!model.keyAim) model.keyAim = { angle: (16 * Math.PI) / 180, power: 0.84 };
      const angle = clamp(model.keyAim.angle, MIN_ANGLE, MAX_ANGLE);
      beginFlight(model, anglePowerToVelocity(angle, model.keyAim.power));
    }
    return;
  }
  if (event.code === "Escape" && model.phase === "aim") {
    event.preventDefault();
    cancelPull(model);
  }
}

type Layout = { zoom: number; water: number; cam: number; w: number; h: number };

function frameFor(model: SkimModel, w: number, h: number) {
  const mobile = w < 760;
  const edge = mobile ? 0.2 : 0.16;
  const water = h * (mobile ? 0.6 : 0.62);
  const base = clamp(Math.min(w / 820, h / 540), 0.62, 1.32);
  const flight = model.flight;
  const follow = model.phase !== "aim" && flight;
  if (!follow) {
    return { cam: SHORE_X - (edge * w) / base, zoom: base, water };
  }
  const stone = flight.stone;
  const height = clamp((-stone.y - 24) / 280, 0, 1);
  const fast = clamp((Math.hypot(stone.vx, stone.vy) - 380) / 980, 0, 1);
  let zoom = base * (1 - 0.28 * Math.max(height, fast));
  if (stone.y < -30) {
    const fit = (water - 66) / -stone.y;
    if (fit > 0) zoom = Math.min(zoom, Math.max(fit, base * 0.5));
  }
  zoom = clamp(zoom, base * 0.5, base);
  return { cam: stone.x - (0.26 * w) / zoom, zoom, water };
}

function smoothFrame(model: SkimModel, w: number, h: number): Layout {
  const desired = frameFor(model, w, h);
  if (!model.viewReady) {
    model.cam = desired.cam;
    model.zoom = desired.zoom;
    model.viewReady = true;
  } else {
    const rate = model.phase === "aim" ? 3.4 : 14;
    const alpha = 1 - Math.exp(-model.frameDt * rate);
    model.cam += (desired.cam - model.cam) * alpha;
    model.zoom += (desired.zoom - model.zoom) * alpha;
  }
  return { zoom: model.zoom, water: desired.water, cam: model.cam, w, h };
}

function toScreen(layout: Layout, x: number, y: number) {
  return { sx: (x - layout.cam) * layout.zoom, sy: layout.water + y * layout.zoom };
}

function stoneAimScreen(layout: Layout, pull: Point | null, time: number, reduced: boolean) {
  const rest = toScreen(layout, LAUNCH_X, LAUNCH_Y);
  if (!pull) return rest;
  const dist = Math.hypot(pull.x, pull.y);
  if (dist < 1) return rest;
  const capped = Math.min(dist, MAX_PULL);
  const room = Math.max(34, Math.min(MAX_PULL, rest.sx - 16));
  const shown = (capped / MAX_PULL) * room;
  let sx = rest.sx + (pull.x / dist) * shown;
  let sy = rest.sy + (pull.y / dist) * shown;
  if (!reduced && capped >= MAX_PULL * 0.85) {
    const wobble = Math.sin(time * 48) * 1.7;
    sx += (-pull.y / dist) * wobble;
    sy += (pull.x / dist) * wobble;
  }
  return {
    sx: Math.max(14, sx),
    sy: clamp(sy, 54, layout.water - 18),
  };
}

export function draw(model: SkimModel, ctx: CanvasRenderingContext2D, w: number, h: number) {
  const layout = smoothFrame(model, w, h);
  const shake = model.reduced ? 0 : model.shake;
  ctx.save();
  if (shake > 0) {
    ctx.translate((Math.random() - 0.5) * 2 * shake, (Math.random() - 0.5) * 2 * shake);
  }
  drawLake(model, ctx, layout);
  drawPreview(model, ctx, layout);
  drawRing(model, ctx, layout);
  drawSling(model, ctx, layout);
  drawTrail(model, ctx, layout);
  drawDrops(model, ctx, layout);
  drawBursts(model, ctx, layout);
  drawFlightStone(model, ctx, layout);
  drawFloaters(model, ctx, layout);
  ctx.restore();
  drawAnchor(model, ctx);
  drawCoach(model, ctx, w, h);
}

/** Canvas throws IndexSizeError when an arc or ellipse radius is not strictly positive. */
function rad(value: number): number {
  return value > 0 ? value : 0.5;
}

function drawLake(model: SkimModel, ctx: CanvasRenderingContext2D, layout: Layout) {
  const { w, h, water } = layout;
  const sky = ctx.createLinearGradient(0, 0, 0, water);
  sky.addColorStop(0, SKY);
  sky.addColorStop(0.38, SUNSET);
  sky.addColorStop(0.72, "#FFD7A8");
  sky.addColorStop(1, BUTTER);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  const sunX = w * 0.78;
  const sunY = water * 0.46;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 78);
  halo.addColorStop(0, "rgba(255, 210, 63, 0.95)");
  halo.addColorStop(1, "rgba(255, 179, 107, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(sunX, sunY, rad(78), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = LEMON;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(sunX, sunY, rad(Math.min(34, w * 0.045)), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawClouds(model, ctx, layout);
  drawRidge(ctx, layout, 0.08, "#D7A8C8", 34, 0.4, 46);
  drawPines(model, ctx, layout);
  drawWater(model, ctx, layout, sunX);
  drawGusts(model, ctx, layout);
  if (model.bestMeters > 0) drawFlag(ctx, layout, model.bestMeters * PX_PER_METER);
  for (const target of model.targets) {
    if (target.kind !== "gust") drawTarget(ctx, layout, target, model.time);
  }
  for (const ripple of model.ripples) drawRipple(ctx, layout, ripple);
  drawPier(model, ctx, layout);
}

function drawClouds(model: SkimModel, ctx: CanvasRenderingContext2D, layout: Layout) {
  const puff = [
    { x: 40, y: 0.18, s: 1 },
    { x: 220, y: 0.3, s: 0.72 },
    { x: 430, y: 0.16, s: 0.9 },
    { x: 640, y: 0.28, s: 0.6 },
  ];
  const drift = model.time * (10 + model.wind * 1.5) - layout.cam * 0.12 * layout.zoom;
  ctx.fillStyle = "rgba(255, 243, 214, 0.92)";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.5;
  for (const cloud of puff) {
    const span = layout.w + 220;
    const x = ((cloud.x + drift) % span + span) % span - 80;
    const y = layout.water * cloud.y;
    const s = cloud.s;
    ctx.beginPath();
    ctx.ellipse(x, y, rad(28 * s), rad(14 * s), 0, 0, Math.PI * 2);
    ctx.ellipse(x + 22 * s, y + 4 * s, rad(20 * s), rad(12 * s), 0, 0, Math.PI * 2);
    ctx.ellipse(x - 20 * s, y + 5 * s, rad(16 * s), rad(10 * s), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fill();
  }
}

function drawRidge(
  ctx: CanvasRenderingContext2D,
  layout: Layout,
  factor: number,
  color: string,
  amp: number,
  seed: number,
  lift: number,
) {
  const shift = -layout.cam * factor * layout.zoom;
  ctx.beginPath();
  ctx.moveTo(0, layout.water);
  for (let x = 0; x <= layout.w; x += 10) {
    const world = (x - shift) / Math.max(0.4, layout.zoom);
    const y =
      layout.water -
      lift * layout.zoom -
      Math.sin(world * 0.012 + seed) * amp * 0.45 * layout.zoom -
      Math.sin(world * 0.004 + seed * 2) * amp * layout.zoom;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(layout.w, layout.water);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

function drawPines(model: SkimModel, ctx: CanvasRenderingContext2D, layout: Layout) {
  drawRidge(ctx, layout, 0.18, "#148C8C", 22, 1.2, 28);
  const shift = -layout.cam * 0.18 * layout.zoom;
  for (let i = 0; i < 9; i++) {
    const sway = Math.sin(model.time * 0.7 + i) * 2;
    const base = ((i * 150 + shift) % (layout.w + 80)) - 20 + sway;
    const ground = layout.water - 30 * layout.zoom;
    const height = (24 + (i % 3) * 10) * layout.zoom;
    ctx.fillStyle = i % 2 === 0 ? "#0B5E66" : "#0E7370";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(base, ground - height);
    ctx.lineTo(base + 12 * layout.zoom, ground);
    ctx.lineTo(base - 12 * layout.zoom, ground);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

function drawWater(
  model: SkimModel,
  ctx: CanvasRenderingContext2D,
  layout: Layout,
  sunX: number,
) {
  const { w, h, water } = layout;
  const lake = ctx.createLinearGradient(0, water, 0, h);
  lake.addColorStop(0, "#8FE3DC");
  lake.addColorStop(0.18, WATER);
  lake.addColorStop(1, DEEP);
  ctx.fillStyle = lake;
  ctx.fillRect(0, water, w, h - water);

  ctx.save();
  ctx.globalAlpha = 0.18 + Math.sin(model.time * 1.4) * 0.04;
  ctx.fillStyle = LEMON;
  for (let i = 0; i < 5; i++) {
    const x = sunX - 36 + i * 18 + Math.sin(model.time * 0.8 + i) * 4;
    ctx.fillRect(x, water + 8, 7, 26 + i * 14);
  }
  ctx.restore();

  const dir = model.wind >= 0 ? 1 : -1;
  const speed = 1.15 + Math.abs(model.wind) * 0.045;
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    const crest = i % 2 === 0 ? "rgba(255, 243, 214, 0.55)" : "rgba(76, 201, 240, 0.35)";
    ctx.strokeStyle = crest;
    for (let x = 0; x <= w; x += 8) {
      const y =
        water +
        16 +
        i * ((h - water) / 7) +
        Math.sin(x * 0.02 - dir * model.time * speed + i * 0.8) * (2.1 + Math.abs(model.wind) * 0.06);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function drawGusts(model: SkimModel, ctx: CanvasRenderingContext2D, layout: Layout) {
  for (const target of model.targets) {
    if (target.kind !== "gust") continue;
    const center = toScreen(layout, target.x, 0);
    const half = 55 * layout.zoom;
    ctx.save();
    ctx.globalAlpha = target.hit ? 0.35 : 0.85;
    const glow = ctx.createLinearGradient(center.sx - half, 0, center.sx + half, 0);
    glow.addColorStop(0, "rgba(255, 210, 63, 0)");
    glow.addColorStop(0.5, "rgba(255, 210, 63, 0.55)");
    glow.addColorStop(1, "rgba(255, 210, 63, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(center.sx, center.sy, rad(half), rad(11 * layout.zoom), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const phase = model.time * (2 + model.wind * 0.08);
    for (let i = -2; i <= 2; i++) {
      const x = center.sx + i * half * 0.28;
      ctx.moveTo(x - 8, center.sy);
      ctx.quadraticCurveTo(x, center.sy - 6 - Math.sin(phase + i) * 3, x + 8, center.sy);
    }
    ctx.stroke();
    ctx.restore();
  }
}

function drawFlag(ctx: CanvasRenderingContext2D, layout: Layout, x: number) {
  const base = toScreen(layout, x, 0);
  const top = base.sy - 28 * layout.zoom;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(base.sx, base.sy);
  ctx.lineTo(base.sx, top);
  ctx.stroke();
  ctx.fillStyle = DROP;
  ctx.beginPath();
  ctx.moveTo(base.sx, top);
  ctx.lineTo(base.sx + 16 * layout.zoom, top + 6 * layout.zoom);
  ctx.lineTo(base.sx, top + 12 * layout.zoom);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawTarget(
  ctx: CanvasRenderingContext2D,
  layout: Layout,
  target: Target,
  time: number,
) {
  const bob = Math.sin(time * 2.1 + target.x * 0.01) * 3;
  const hop = target.hit ? Math.sin(target.anim * Math.PI) : 0;
  const p = toScreen(layout, target.x + (target.kind === "duck" ? target.anim * 64 : 0), 0);
  p.sy = layout.water + bob - hop * 26 * layout.zoom;
  const z = layout.zoom;
  ctx.save();
  ctx.translate(p.sx, p.sy);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  if (target.kind === "lily") drawLily(ctx, z, target.hit);
  else if (target.kind === "buoy") drawBuoy(ctx, z, target);
  else drawDuck(ctx, z, target, time);
  ctx.restore();
}

function drawLily(ctx: CanvasRenderingContext2D, z: number, hit: boolean) {
  ctx.fillStyle = hit ? "#7DFFC4" : "#1FA37A";
  ctx.beginPath();
  ctx.ellipse(0, 2 * z, rad(36 * z), rad(12 * z), -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#148C5A";
  ctx.beginPath();
  ctx.ellipse(-8 * z, 2 * z, rad(16 * z), rad(7 * z), 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = DROP;
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * 6 * z, -6 * z + Math.sin(a) * 4 * z, rad(4.5 * z), rad(7 * z), a, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = LEMON;
  ctx.beginPath();
  ctx.arc(0, -6 * z, rad(3.2 * z), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawBuoy(ctx: CanvasRenderingContext2D, z: number, target: Target) {
  const wobble = target.hit ? Math.sin(target.anim * 18) * (1 - target.anim) * 0.35 : 0;
  ctx.rotate(wobble);
  ctx.lineWidth = 2.5;
  const r = rad(14 * z);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 === 0 ? LEMON : DROP;
    ctx.beginPath();
    ctx.arc(0, 0, r, (i / 6) * Math.PI * 2, ((i + 1) / 6) * Math.PI * 2);
    ctx.arc(0, 0, rad(r * 0.55), ((i + 1) / 6) * Math.PI * 2, (i / 6) * Math.PI * 2, true);
    ctx.closePath();
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.arc(0, 0, rad(r * 0.55), 0, Math.PI * 2);
  ctx.stroke();
}

function drawDuck(ctx: CanvasRenderingContext2D, z: number, target: Target, time: number) {
  const flutter = target.hit ? Math.sin(time * 28) * (1 - target.anim) * 2.5 * z : 0;
  ctx.fillStyle = LEMON;
  ctx.beginPath();
  ctx.ellipse(0, 0, rad(16 * z), rad(9 * z), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(10 * z, -7 * z, rad(6 * z), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#FF8A3D";
  ctx.beginPath();
  ctx.moveTo(14 * z, -7 * z);
  ctx.lineTo(22 * z, -4 * z);
  ctx.lineTo(14 * z, -2 * z);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(12 * z, -8 * z, rad(1.3 * z), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = target.hit ? BUTTER : "#F0B429";
  ctx.beginPath();
  ctx.ellipse(-2 * z, 1 * z, rad(7 * z), rad(Math.max(1.2 * z, 4 * z + flutter)), -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawRipple(ctx: CanvasRenderingContext2D, layout: Layout, ripple: Ripple) {
  const p = toScreen(layout, ripple.x, 0);
  const radius = rad((8 + ripple.age * 78) * layout.zoom);
  ctx.beginPath();
  ctx.ellipse(p.sx, p.sy, radius, rad(radius * 0.34), 0, 0, Math.PI * 2);
  ctx.strokeStyle = ripple.tone === "plunk" ? DROP : ripple.tone === "perfect" ? LEMON : MINT;
  ctx.globalAlpha = Math.max(0, 1 - ripple.age / 1.15);
  ctx.lineWidth = ripple.tone === "perfect" ? 3 : 2;
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawPier(model: SkimModel, ctx: CanvasRenderingContext2D, layout: Layout) {
  const z = layout.zoom;
  const posts = [-72, -40, -8, 24, 52];
  for (const x of posts) {
    const top = toScreen(layout, x, -32);
    const foot = toScreen(layout, x, 42);
    ctx.fillStyle = WOOD_DARK;
    ctx.fillRect(top.sx, top.sy, 8 * z, foot.sy - top.sy);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(top.sx, top.sy, 8 * z, foot.sy - top.sy);
    const foam = toScreen(layout, x + 4, 0);
    ctx.fillStyle = "rgba(255, 243, 214, 0.85)";
    ctx.beginPath();
    ctx.ellipse(foam.sx, foam.sy, rad(10 * z), rad(3.5 * z), 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const left = toScreen(layout, -110, -32);
  const right = toScreen(layout, SHORE_X, -18);
  ctx.fillStyle = WOOD;
  ctx.fillRect(left.sx, left.sy, right.sx - left.sx, (14 * layout.zoom));
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(left.sx, left.sy, right.sx - left.sx, 14 * layout.zoom);
  ctx.beginPath();
  for (let i = 1; i <= 3; i++) {
    const y = left.sy + i * 3.4 * z;
    ctx.moveTo(left.sx, y);
    ctx.lineTo(right.sx, y);
  }
  ctx.strokeStyle = "rgba(27, 21, 48, 0.35)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const bollard = toScreen(layout, -58, -32);
  ctx.strokeStyle = INK;
  ctx.fillStyle = WOOD_DARK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(bollard.sx, bollard.sy - 16 * z, 8 * z, 18 * z, 3);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(bollard.sx + 4 * z, bollard.sy - 4 * z, rad(7 * z), Math.PI * 0.15, Math.PI * 1.5);
  ctx.stroke();

  drawPennant(model, ctx, layout);
  drawFork(ctx, layout);
}

function drawPennant(model: SkimModel, ctx: CanvasRenderingContext2D, layout: Layout) {
  const pole = toScreen(layout, 42, -32);
  const tip = toScreen(layout, 42, -78);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pole.sx, pole.sy);
  ctx.lineTo(tip.sx, tip.sy);
  ctx.stroke();
  const flutter = Math.sin(model.time * (5 + Math.abs(model.wind) * 0.35)) * (3 + Math.abs(model.wind) * 0.35);
  const reach = toScreen(layout, 42 + 18 + model.wind * 1.5, -68 + flutter);
  ctx.fillStyle = model.wind >= 0 ? DROP : LEMON;
  ctx.beginPath();
  ctx.moveTo(tip.sx, tip.sy);
  ctx.lineTo(reach.sx, reach.sy);
  ctx.lineTo(tip.sx, tip.sy + 12 * layout.zoom);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

function drawFork(ctx: CanvasRenderingContext2D, layout: Layout) {
  const crotch = toScreen(layout, -30, -30);
  const top = toScreen(layout, -8, -78);
  const bot = toScreen(layout, -8, -22);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = WOOD;
  ctx.lineWidth = Math.max(7, 8 * layout.zoom);
  ctx.beginPath();
  ctx.moveTo(crotch.sx, crotch.sy);
  ctx.lineTo(top.sx, top.sy);
  ctx.moveTo(crotch.sx, crotch.sy);
  ctx.lineTo(bot.sx, bot.sy);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

function drawPreview(model: SkimModel, ctx: CanvasRenderingContext2D, layout: Layout) {
  if (model.phase !== "aim") return;
  const velocity = aimVelocity(model);
  if (!velocity) return;
  const preview = previewLaunch(velocity.vx, velocity.vy, model.wind);
  const color = ARC_COLOR[preview.tone];
  traceArc(ctx, layout, preview, color);
  const end = preview.samples[preview.samples.length - 1];
  if (!end) return;
  const p = toScreen(layout, end.x, 0);
  const along = Math.max(80, preview.speed);
  const entryVy = Math.tan(preview.incidence) * Math.max(80, preview.vx);
  const tick = 18;
  ctx.beginPath();
  ctx.moveTo(p.sx, p.sy);
  ctx.lineTo(p.sx + (preview.vx / along) * tick, p.sy + (entryVy / along) * tick);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();
  if (preview.tone === "flat" || preview.tone === "steep") {
    paintText(
      ctx,
      preview.tone === "flat" ? "FLAT!" : "STEEP!",
      p.sx,
      Math.max(36, p.sy - 28),
      color,
      16,
    );
  }
}

function traceArc(
  ctx: CanvasRenderingContext2D,
  layout: Layout,
  preview: LaunchPreview,
  color: string,
) {
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  preview.samples.forEach((sample, index) => {
    const p = toScreen(layout, sample.x, sample.y);
    if (index === 0) ctx.moveTo(p.sx, p.sy);
    else ctx.lineTo(p.sx, p.sy);
  });
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  preview.samples.forEach((sample, index) => {
    if (index % 3 !== 0) return;
    const p = toScreen(layout, sample.x, sample.y);
    ctx.beginPath();
    ctx.arc(p.sx, p.sy, rad(3.4), 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = INK;
    ctx.stroke();
  });
}

function drawRing(model: SkimModel, ctx: CanvasRenderingContext2D, layout: Layout) {
  const flight = model.flight;
  if (model.phase !== "flight" || !flight?.alive || flight.locked || flight.stone.vy <= 0) return;
  const predicted = predictEntry(flight.stone, model.wind);
  if (!predicted || predicted.t > 0.45) return;
  const p = toScreen(layout, predicted.x, 0);
  const radius = rad(9 + 28 * (predicted.t / 0.45));
  ctx.beginPath();
  ctx.arc(p.sx, p.sy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = LEMON;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = LEMON;
  ctx.beginPath();
  ctx.arc(p.sx, p.sy, rad(2.4), 0, Math.PI * 2);
  ctx.fill();
}

function drawSling(model: SkimModel, ctx: CanvasRenderingContext2D, layout: Layout) {
  const pull = model.phase === "aim" ? shownPull(model) : null;
  const pouch =
    model.phase === "aim"
      ? stoneAimScreen(layout, pull, model.time, model.reduced)
      : toScreen(layout, LAUNCH_X, LAUNCH_Y);
  const top = toScreen(layout, -8, -78);
  const bot = toScreen(layout, -8, -22);
  ctx.lineCap = "round";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(top.sx, top.sy);
  ctx.lineTo(pouch.sx, pouch.sy);
  ctx.moveTo(bot.sx, bot.sy);
  ctx.lineTo(pouch.sx, pouch.sy);
  ctx.stroke();
  ctx.strokeStyle = "#FF8AB4";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(top.sx, top.sy);
  ctx.lineTo(pouch.sx, pouch.sy);
  ctx.moveTo(bot.sx, bot.sy);
  ctx.lineTo(pouch.sx, pouch.sy);
  ctx.stroke();
  if (model.phase === "aim") {
    const rot = pull ? Math.atan2(pull.y, pull.x) : -0.4;
    drawStone(ctx, pouch.sx, pouch.sy, rot, Math.max(7, 8 * layout.zoom), false);
  }
}

function drawTrail(model: SkimModel, ctx: CanvasRenderingContext2D, layout: Layout) {
  const flight = model.flight;
  if (!flight) return;
  const gold = flight.gold > 0;
  flight.trail.forEach((point, index) => {
    const t = (index + 1) / flight.trail.length;
    const p = toScreen(layout, point.x, point.y);
    ctx.globalAlpha = 0.15 + t * 0.55;
    ctx.fillStyle = gold ? LEMON : BUTTER;
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, rad((1.5 + t * 7) * layout.zoom), rad((1 + t * 3) * layout.zoom), 0, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

function drawDrops(model: SkimModel, ctx: CanvasRenderingContext2D, layout: Layout) {
  for (const drop of model.drops) {
    const p = toScreen(layout, drop.x, drop.y);
    ctx.globalAlpha = Math.max(0, drop.life / drop.max);
    ctx.fillStyle = drop.color;
    ctx.beginPath();
    ctx.arc(p.sx, p.sy, rad(drop.r), 0, Math.PI * 2);
    ctx.fill();
    if (drop.bubble) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function drawBursts(model: SkimModel, ctx: CanvasRenderingContext2D, layout: Layout) {
  for (const burst of model.bursts) {
    const p = toScreen(layout, burst.x, burst.y);
    const alpha = 1 - burst.age / 0.42;
    const length = (10 + burst.age * 90) * layout.zoom;
    ctx.save();
    ctx.translate(p.sx, p.sy);
    ctx.globalAlpha = alpha;
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + burst.age;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * 4, Math.sin(angle) * 4);
      ctx.lineTo(Math.cos(angle) * length, Math.sin(angle) * length);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.strokeStyle = LEMON;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawFlightStone(model: SkimModel, ctx: CanvasRenderingContext2D, layout: Layout) {
  const flight = model.flight;
  if (!flight || model.phase === "aim") return;
  const y = flight.stone.y + (flight.alive ? 0 : Math.min(18, flight.sink * 22));
  const p = toScreen(layout, flight.stone.x, y);
  if (!flight.alive && y > 8) return;
  drawStone(ctx, p.sx, p.sy, flight.spin, Math.max(7, 8 * layout.zoom), flight.gold > 0);
}

function drawStone(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  rot: number,
  radius: number,
  gold: boolean,
) {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(rot);
  ctx.fillStyle = gold ? LEMON : "#F6E2C0";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, rad(radius * 1.2), rad(radius * 0.82), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = gold ? BUTTER : "#D4894A";
  ctx.beginPath();
  ctx.ellipse(0, 0, rad(radius * 0.7), rad(radius * 0.26), 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "rgba(255, 243, 214, 0.95)";
  ctx.beginPath();
  ctx.ellipse(-radius * 0.32, -radius * 0.22, rad(radius * 0.28), rad(radius * 0.16), -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFloaters(model: SkimModel, ctx: CanvasRenderingContext2D, layout: Layout) {
  for (const floater of model.floaters) {
    const p = toScreen(layout, floater.x, floater.y);
    ctx.globalAlpha = Math.max(0, floater.life / floater.max);
    ctx.font = uiFont(800, floater.size);
    const half = ctx.measureText(floater.text).width / 2 + 10;
    const x = Math.max(half, Math.min(layout.w - half, p.sx));
    paintText(ctx, floater.text, x, p.sy, floater.color, floater.size);
  }
  ctx.globalAlpha = 1;
}

function paintText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  fill: string,
  size: number,
) {
  ctx.font = uiFont(800, size);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.miterLimit = 2;
  ctx.lineWidth = Math.max(2.4, size * 0.16);
  ctx.strokeStyle = INK;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

function drawAnchor(model: SkimModel, ctx: CanvasRenderingContext2D) {
  if (!model.dragging || !model.anchor || !model.pointer) return;
  ctx.save();
  ctx.strokeStyle = "rgba(27, 21, 48, 0.45)";
  ctx.fillStyle = "rgba(255, 243, 214, 0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(model.anchor.x, model.anchor.y, rad(16), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(model.anchor.x, model.anchor.y);
  ctx.lineTo(model.pointer.x, model.pointer.y);
  ctx.stroke();
  ctx.restore();
}

function drawCoach(model: SkimModel, ctx: CanvasRenderingContext2D, w: number, h: number) {
  if (!model.introduced && model.phase === "aim" && !model.dragging && !model.keyAim) {
    const alpha = 0.62 + Math.sin(model.time * 3) * 0.18;
    const x0 = w * 0.68;
    const y0 = h * 0.7;
    const x1 = x0 - Math.min(110, w * 0.28);
    const y1 = y0 + 26;
    const travel = (Math.sin(model.time * 2.2) + 1) / 2;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = INK;
    ctx.fillStyle = BUTTER;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 6]);
    ctx.lineDashOffset = -model.time * 24;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.setLineDash([]);
    const tx = x0 + (x1 - x0) * travel;
    const ty = y0 + (y1 - y0) * travel;
    ctx.beginPath();
    ctx.arc(tx, ty, rad(11), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    paintText(ctx, "Drag anywhere to aim", (x0 + x1) / 2, y0 - 28, BUTTER, 15);
    ctx.restore();
  }

  if (!model.tappedOnce && model.throws.length === 0 && model.phase === "flight") {
    const alpha = 0.55 + Math.sin(model.time * 5) * 0.3;
    ctx.save();
    ctx.globalAlpha = alpha;
    const text = "TAP ON SPLASH FOR BOOST";
    ctx.font = uiFont(800, 12);
    const width = ctx.measureText(text).width + 22;
    const x = w / 2 - width / 2;
    const y = h - 46;
    ctx.fillStyle = BUTTER;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    roundRect(ctx, x, y, width, 26, 13);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = uiFont(800, 12);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, w / 2, y + 13);
    ctx.restore();
  }

  if (model.phase === "settle" && model.summary) {
    drawThrowSummary(model, ctx, w, h);
  }
}

function drawThrowSummary(model: SkimModel, ctx: CanvasRenderingContext2D, w: number, h: number) {
  const summary = model.summary;
  if (!summary) return;
  const fade = Math.min(1, model.settleElapsed / CARD_FADE);
  if (fade <= 0) return;

  const boxW = Math.min(w - 28, 320);
  const padX = 16;
  const inner = boxW - padX * 2;
  const chips = summaryChips(summary);
  ctx.font = uiFont(800, 14);
  const chipH = 24;
  const chipGap = 6;
  const chipWidths = chips.map((chip) => Math.min(inner, ctx.measureText(chip.text).width + 16));
  const chipRows = packChipRows(chipWidths, inner, chipGap);
  const secondaryH = chipRows.length * chipH + Math.max(0, chipRows.length - 1) * chipGap;

  const boxH = 14 + 22 + 8 + 34 + 10 + secondaryH + 8 + 16 + 18;
  const x = (w - boxW) / 2;
  const y = Math.max(64, h * 0.17);
  const remain = Math.max(0, model.settle) / SETTLE_HOLD;

  ctx.save();
  ctx.globalAlpha = fade;
  ctx.fillStyle = INK;
  roundRect(ctx, x + 5, y + 5, boxW, boxH, 18);
  ctx.fill();
  ctx.fillStyle = BUTTER;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, boxW, boxH, 18);
  ctx.fill();
  ctx.stroke();

  const eyebrow = summary.isNewBest
    ? "★ NEW BEST THROW!"
    : summary.totalStones > 0
      ? `STONE ${summary.stoneIndex} OF ${summary.totalStones}`
      : `STONE ${summary.stoneIndex}`;
  ctx.font = uiFont(800, 11);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (summary.isNewBest) {
    const badgeW = Math.min(inner, ctx.measureText(eyebrow).width + 16);
    const badgeH = 20;
    const badgeX = x + (boxW - badgeW) / 2;
    const badgeY = y + 13;
    ctx.fillStyle = LEMON;
    ctx.lineWidth = 2;
    roundRect(ctx, badgeX, badgeY, badgeW, badgeH, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.fillText(eyebrow, x + boxW / 2, badgeY + badgeH / 2 + 0.5);
  } else {
    ctx.fillStyle = INK;
    ctx.fillText(eyebrow, x + boxW / 2, y + 24);
  }

  const heroY = y + 14 + 22 + 8 + 16;
  drawHeroStats(ctx, summary, x + boxW / 2, heroY, inner);

  let rowY = heroY + 26;
  for (const row of chipRows) {
    const rowW = row.reduce((sum, index) => sum + chipWidths[index]!, 0) + chipGap * Math.max(0, row.length - 1);
    let cursor = x + (boxW - rowW) / 2;
    for (const index of row) {
      const chip = chips[index];
      const width = chipWidths[index];
      if (!chip || width === undefined) continue;
      drawChip(ctx, chip, cursor, rowY, width, chipH);
      cursor += width + chipGap;
    }
    rowY += chipH + chipGap;
  }

  const hintT = model.settleElapsed <= SETTLE_GRACE ? 0 : Math.min(1, (model.settleElapsed - SETTLE_GRACE) / 0.2);
  if (hintT > 0) {
    ctx.globalAlpha = fade * hintT;
    ctx.font = uiFont(700, 11);
    ctx.fillStyle = "rgba(27, 21, 48, 0.58)";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Tap anywhere to continue", x + boxW / 2, y + boxH - 24);
    ctx.globalAlpha = fade;
  }

  const barX = x + 14;
  const barY = y + boxH - 11;
  const barW = boxW - 28;
  ctx.fillStyle = "rgba(27, 21, 48, 0.14)";
  roundRect(ctx, barX, barY, barW, 4, 2);
  ctx.fill();
  const fillW = barW * remain;
  if (fillW > 1) {
    ctx.fillStyle = WATER;
    roundRect(ctx, barX, barY, fillW, 4, 2);
    ctx.fill();
  }
  ctx.restore();
}

function packChipRows(widths: number[], max: number, gap: number): number[][] {
  const rows: number[][] = [];
  let row: number[] = [];
  let used = 0;
  widths.forEach((width, index) => {
    const next = row.length === 0 ? width : used + gap + width;
    if (row.length > 0 && next > max) {
      rows.push(row);
      row = [index];
      used = width;
      return;
    }
    row.push(index);
    used = next;
  });
  if (row.length > 0) rows.push(row);
  return rows;
}

function summaryChips(summary: ThrowSummary): { text: string; fill: string }[] {
  const chips = [{ text: `+${summary.points.toLocaleString("en-US")} pts`, fill: LEMON }];
  if (summary.perfects > 0) chips.push({ text: `✨ ${summary.perfects} PERFECT`, fill: MINT });
  if (summary.targetsHit > 0) {
    const label = summary.targetsHit === 1 ? "TARGET" : "TARGETS";
    chips.push({ text: `🎯 ${summary.targetsHit} ${label}`, fill: SKY });
  }
  return chips;
}

function drawChip(
  ctx: CanvasRenderingContext2D,
  chip: { text: string; fill: string },
  x: number,
  y: number,
  width: number,
  height: number,
) {
  ctx.fillStyle = chip.fill;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, width, height, 12);
  ctx.fill();
  ctx.stroke();
  ctx.font = uiFont(800, 14);
  ctx.fillStyle = INK;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(chip.text, x + width / 2, y + height / 2 + 0.5);
}

function drawHeroStats(ctx: CanvasRenderingContext2D, summary: ThrowSummary, cx: number, cy: number, inner: number) {
  const left = `${summary.meters.toFixed(1)}m`;
  const right = summary.skips === 0 ? "PLUNK!" : `${summary.skips} ${summary.skips === 1 ? "SKIP" : "SKIPS"}`;
  let size = 26;
  const gap = 14;
  const dot = 5;
  let leftW = 0;
  let rightW = 0;
  const fit = () => {
    ctx.font = uiFont(800, size, true);
    leftW = ctx.measureText(left).width;
    rightW = ctx.measureText(right).width;
    return leftW + rightW + gap * 2 + dot;
  };
  while (fit() > inner && size > 18) size -= 1;
  fit();
  const group = leftW + gap * 2 + dot + rightW;
  const start = cx - group / 2;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = INK;
  ctx.fillText(left, start + leftW / 2, cy);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(start + leftW + gap + dot / 2, cy, dot / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = summary.skips === 0 ? DROP : WATER;
  ctx.fillText(right, start + leftW + gap * 2 + dot + rightW / 2, cy);
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}

export function downloadPostcard(model: SkimModel) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = BUTTER;
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;
  ctx.strokeRect(36, 36, 1008, 1278);

  ctx.fillStyle = INK;
  ctx.font = uiFont(800, 28);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("PLAYDROP", 84, 120);
  ctx.font = uiFont(400, 108, true);
  ctx.fillText("SKIM", 84, 240);
  ctx.font = uiFont(700, 28);
  ctx.fillText(model.mode === "daily" ? `Daily #${model.day}  ·  ${model.dateKey}` : "Practice lake", 88, 300);
  ctx.fillText(formatWind(model.wind), 88, 344);

  const panelY = 390;
  const sky = ctx.createLinearGradient(0, panelY, 0, panelY + 460);
  sky.addColorStop(0, SKY);
  sky.addColorStop(0.45, SUNSET);
  sky.addColorStop(0.62, BUTTER);
  sky.addColorStop(0.62, WATER);
  sky.addColorStop(1, DEEP);
  ctx.fillStyle = sky;
  ctx.fillRect(84, panelY, 912, 500);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.strokeRect(84, panelY, 912, 500);
  ctx.fillStyle = LEMON;
  ctx.beginPath();
  ctx.arc(860, panelY + 120, rad(54), 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  model.throws.slice(0, 3).forEach((item, index) => {
    const perfects = item.qualities.filter((quality) => quality === "perfect").length;
    ctx.strokeStyle = perfects > 0 ? LEMON : MINT;
    ctx.beginPath();
    const baseY = panelY + 330 - index * 28;
    ctx.moveTo(150, baseY);
    const hops = Math.max(1, item.skips);
    const hopStep = hops > 1 ? Math.min(90, 780 / hops) : 90;
    for (let hop = 1; hop <= hops; hop++) {
      const x = 150 + hop * hopStep;
      ctx.quadraticCurveTo(x - hopStep * 0.4, baseY - 34 - hop * 4, Math.min(930, x), baseY + 8);
    }
    ctx.stroke();
  });

  const total = totalPoints(model);
  const rank = model.mode === "daily" && model.phase === "results" ? rankFor(total) : rankFor(model.best || total);
  ctx.fillStyle = INK;
  ctx.textAlign = "left";
  ctx.font = uiFont(400, 64, true);
  ctx.fillText(rank.name, 84, 980);
  ctx.font = uiFont(700, 28);
  ctx.fillText(rank.blurb, 84, 1030);
  model.throws.slice(0, 3).forEach((item, index) => {
    ctx.fillText(stoneLine(item), 84, 1100 + index * 40);
  });
  ctx.font = uiFont(700, 24);
  ctx.fillText(`${SITE_URL.replace("https://", "")}/games/skim`, 84, 1260);

  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `playdrop-skim-${model.dateKey}.png`;
    link.click();
    URL.revokeObjectURL(url);
  });
}
