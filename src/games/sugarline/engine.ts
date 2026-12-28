import { sfx } from "@/lib/audio";
import { motionScale, uiFont } from "@/lib/canvas";
import { dailyIndex, utcDateKey } from "@/lib/daily";
import { recordDailyCompletion } from "@/lib/progress";
import { SITE_URL } from "@/lib/site";
import { readNumber, writeNumber } from "@/lib/storage";
import {
  BASE_SPEED,
  BOOST_SPEED,
  BUMP_SPEED,
  CAR_HALF_L,
  CAR_HALF_W,
  COURSE_LENGTH,
  OFFROAD_SPEED,
  ROAD_HALF,
  type CoursePickup,
  type PickupKind,
  type SugarCourse,
  comboMultiplier,
  STEER_AFTER,
  dailyCourse,
  finishBonus,
  nearestAssistX,
  practiceCourse,
  practiceSeed,
  rankFor,
  sampleAt,
  scoreDistance,
  scoreNearMiss,
  scorePickup,
  shareGlyphs,
} from "@/lib/sugarline";
import { countNoun } from "@/lib/copy";

export type SugarMode = "daily" | "practice";
export type SugarPhase = "ready" | "racing" | "results";

const INK = "#1B1530";
const PAPER = "#FFFDF6";
const LEMON = "#FFD23F";
const DROP = "#FF4D8D";
const MINT = "#3DDC97";
const SKY = "#4CC9F0";
const TANGERINE = "#FF8A3D";
const ROAD = "#3A2A4A";
const ROAD_EDGE = "#FF8FB8";
const GRASS = "#FF6BA8";
const GRASS_DEEP = "#E23D86";

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  r: number;
};

type Floater = { x: number; y: number; text: string; life: number; max: number; color: string; size: number };
type Skid = { x: number; y: number; life: number };
type LivePickup = CoursePickup & { taken: boolean; near: boolean; worldX: number };

export type SugarHud = {
  mode: SugarMode;
  phase: SugarPhase;
  scoreLabel: string;
  comboLabel: string;
  distLabel: string;
  speedLabel: string;
  hint: boolean;
  rank: string;
  blurb: string;
  totalLabel: string;
  bestLabel: string;
  newBest: boolean;
  distanceLabel: string;
  comboBestLabel: string;
  share: string;
  lines: string[];
};

export type SugarModel = {
  mode: SugarMode;
  dateKey: string;
  day: number;
  course: SugarCourse;
  pickups: LivePickup[];
  phase: SugarPhase;
  s: number;
  x: number;
  vx: number;
  speed: number;
  heading: number;
  drift: number;
  steer: number;
  holdLeft: boolean;
  holdRight: boolean;
  keyLeft: boolean;
  keyRight: boolean;
  dragging: boolean;
  dragSteer: number;
  activePointer: number | null;
  tapAge: number;
  score: number;
  combo: number;
  bestCombo: number;
  sprinkles: number;
  gates: number;
  nearMisses: number;
  bumps: number;
  boosts: number;
  boostLife: number;
  bumpLife: number;
  invuln: number;
  hint: boolean;
  particles: Particle[];
  floaters: Floater[];
  skids: Skid[];
  shake: number;
  time: number;
  best: number;
  newBest: boolean;
  hudDirty: boolean;
  practiceSeed: number;
  finished: boolean;
};

function storageKey(mode: SugarMode, dateKey: string): string {
  return mode === "daily" ? `playdrop-sugarline-${dateKey}` : "playdrop-sugarline-practice";
}

function livePickups(course: SugarCourse): LivePickup[] {
  return course.pickups.map((item) => ({ ...item, taken: false, near: false, worldX: item.x }));
}

export function createSugar(mode: SugarMode = "daily"): SugarModel {
  const dateKey = utcDateKey();
  const seed = mode === "daily" ? undefined : practiceSeed();
  const course = mode === "daily" ? dailyCourse(dateKey) : practiceCourse(seed ?? 1);
  return {
    mode,
    dateKey,
    day: Math.max(1, dailyIndex(dateKey)),
    course,
    pickups: livePickups(course),
    phase: "ready",
    s: 8,
    x: 0,
    vx: 0,
    speed: BASE_SPEED * 0.72,
    heading: 0,
    drift: 0,
    steer: 0,
    holdLeft: false,
    holdRight: false,
    keyLeft: false,
    keyRight: false,
    dragging: false,
    dragSteer: 0,
    activePointer: null,
    tapAge: 0,
    score: 0,
    combo: 1,
    bestCombo: 1,
    sprinkles: 0,
    gates: 0,
    nearMisses: 0,
    bumps: 0,
    boosts: 0,
    boostLife: 0,
    bumpLife: 0,
    invuln: 0,
    hint: true,
    particles: [],
    floaters: [],
    skids: [],
    shake: 0,
    time: 0,
    best: readNumber(storageKey(mode, dateKey)) ?? 0,
    newBest: false,
    hudDirty: true,
    practiceSeed: seed ?? course.seed,
    finished: false,
  };
}

export function replaceSugar(model: SugarModel, mode: SugarMode) {
  Object.assign(model, createSugar(mode));
  model.hudDirty = true;
}

export function showHint(model: SugarModel) {
  model.hint = true;
  model.hudDirty = true;
}

function dismissHint(model: SugarModel) {
  if (!model.hint) return;
  model.hint = false;
  model.hudDirty = true;
}

function currentSteer(model: SugarModel): number {
  let steer = 0;
  if (model.holdLeft || model.keyLeft) steer -= 1;
  if (model.holdRight || model.keyRight) steer += 1;
  return Math.max(-1, Math.min(1, steer));
}

function burst(model: SugarModel, x: number, y: number, color: string, count: number, speed: number) {
  const scale = motionScale();
  const n = Math.max(4, Math.round(count / scale));
  for (let i = 0; i < n; i++) {
    const angle = (Math.PI * 2 * i) / n + Math.random() * 0.4;
    const mag = speed * (0.45 + Math.random());
    model.particles.push({
      x,
      y,
      vx: Math.cos(angle) * mag,
      vy: Math.sin(angle) * mag,
      life: 0.35 + Math.random() * 0.3,
      max: 0.65,
      color,
      r: 2.2 + Math.random() * 2.4,
    });
  }
}

function pop(model: SugarModel, x: number, y: number, text: string, color: string, size = 18) {
  model.floaters.push({ x, y, text, life: 0.9, max: 0.9, color, size });
}

function addScore(model: SugarModel, amount: number) {
  model.score += amount;
  model.hudDirty = true;
}

function breakCombo(model: SugarModel) {
  model.combo = 1;
  model.hudDirty = true;
}

function bumpCombo(model: SugarModel) {
  model.combo = comboMultiplier(model.combo + 1);
  model.bestCombo = Math.max(model.bestCombo, model.combo);
  model.hudDirty = true;
}

function finishRun(model: SugarModel) {
  if (model.finished) return;
  model.finished = true;
  model.phase = "results";
  addScore(model, finishBonus(model.combo));
  addScore(model, scoreDistance(model.s));
  const key = storageKey(model.mode, model.dateKey);
  model.newBest = model.score >= model.best;
  if (model.newBest) {
    model.best = model.score;
    writeNumber(key, model.score);
  }
  if (model.mode === "daily") recordDailyCompletion("sugarline", model.dateKey);
  sfx.finish();
  model.hudDirty = true;
}

function startIfNeeded(model: SugarModel) {
  if (model.phase === "ready") {
    model.phase = "racing";
    model.hudDirty = true;
  }
}

function applyHalfSteer(model: SugarModel, canvas: HTMLCanvasElement, clientX: number) {
  const rect = canvas.getBoundingClientRect();
  const x = clientX - rect.left;
  const left = x < rect.width * 0.5;
  model.holdLeft = left;
  model.holdRight = !left;
  model.dragSteer = 0;
}

export function pointerDown(
  model: SugarModel,
  canvas: HTMLCanvasElement,
  clientX: number,
  pointerId = 1,
) {
  if (model.phase === "results") return;
  if (model.activePointer !== null && model.activePointer !== pointerId) return;
  sfx.unlock();
  model.activePointer = pointerId;
  model.dragging = true;
  model.tapAge = 0;
  applyHalfSteer(model, canvas, clientX);
  const steer = currentSteer(model);
  if (steer !== 0) model.vx += steer * STEER_AFTER.tapImpulse;
  dismissHint(model);
  startIfNeeded(model);
}

export function pointerMove(
  model: SugarModel,
  canvas: HTMLCanvasElement,
  clientX: number,
  pointerId = 1,
) {
  if (!model.dragging || model.phase === "results") return;
  if (model.activePointer !== null && model.activePointer !== pointerId) return;
  applyHalfSteer(model, canvas, clientX);
}

export function pointerUp(model: SugarModel, pointerId = 1) {
  if (model.activePointer !== null && model.activePointer !== pointerId) return;
  model.dragging = false;
  model.holdLeft = false;
  model.holdRight = false;
  model.dragSteer = 0;
  model.activePointer = null;
}

export function pointerCancel(model: SugarModel, pointerId = 1) {
  pointerUp(model, pointerId);
}

export function onKeyDown(model: SugarModel, event: KeyboardEvent) {
  if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") {
    event.preventDefault();
    model.keyLeft = true;
    dismissHint(model);
    startIfNeeded(model);
    sfx.unlock();
  }
  if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") {
    event.preventDefault();
    model.keyRight = true;
    dismissHint(model);
    startIfNeeded(model);
    sfx.unlock();
  }
}

export function onKeyUp(model: SugarModel, event: KeyboardEvent) {
  if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") model.keyLeft = false;
  if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") model.keyRight = false;
}

function hazardRadius(kind: PickupKind): number {
  if (kind === "traffic") return 0.42;
  if (kind === "log") return 0.38;
  if (kind === "cone") return 0.26;
  if (kind === "gate") return 0.92;
  if (kind === "boost") return 0.46;
  return 0.22;
}

function collect(model: SugarModel, item: LivePickup, drifting: boolean) {
  item.taken = true;
  const gained = scorePickup(item.kind, model.combo, drifting);
  addScore(model, gained);
  const road = sampleAt(model.course.samples, item.s);
  const px = road.center + item.worldX;
  if (item.kind === "sprinkle") {
    model.sprinkles += 1;
    sfx.coin();
    burst(model, px, 0, item.color, 10, 90);
    pop(model, px, 0, `+${gained}`, LEMON, 16);
  } else if (item.kind === "gate") {
    model.gates += 1;
    bumpCombo(model);
    sfx.gate();
    burst(model, px, 0, drifting ? DROP : MINT, 16, 120);
    pop(model, px, 0, drifting ? `DRIFT GATE ×${model.combo}` : `GATE ×${model.combo}`, DROP, 18);
  } else if (item.kind === "boost") {
    model.boosts += 1;
    model.boostLife = 1.35;
    bumpCombo(model);
    sfx.boost();
    burst(model, px, 0, LEMON, 18, 140);
    pop(model, px, 0, "BOOST", LEMON, 20);
  }
}

function crash(model: SugarModel, item: LivePickup) {
  if (model.invuln > 0) return;
  item.taken = item.kind !== "traffic";
  model.bumps += 1;
  model.bumpLife = 0.55;
  model.invuln = 0.7;
  model.speed = BUMP_SPEED;
  model.shake = 10;
  breakCombo(model);
  sfx.bump();
  const road = sampleAt(model.course.samples, model.s);
  burst(model, road.center + model.x, 0, TANGERINE, 14, 110);
  pop(model, road.center + model.x, 0, "BUMP", TANGERINE, 18);
}

export function tick(model: SugarModel, dt: number) {
  model.time += dt;
  const scale = motionScale();
  const step = dt;
  model.shake = Math.max(0, model.shake - dt * 26);
  model.boostLife = Math.max(0, model.boostLife - dt);
  model.bumpLife = Math.max(0, model.bumpLife - dt);
  model.invuln = Math.max(0, model.invuln - dt);

  for (const particle of model.particles) {
    particle.life -= dt;
    particle.x += particle.vx * dt * 0.02;
    particle.y += particle.vy * dt * 0.02;
    particle.vy += 40 * dt;
  }
  model.particles = model.particles.filter((particle) => particle.life > 0);
  for (const floater of model.floaters) {
    floater.life -= dt;
    floater.y -= dt * 0.8;
  }
  model.floaters = model.floaters.filter((floater) => floater.life > 0);
  for (const skid of model.skids) skid.life -= dt;
  model.skids = model.skids.filter((skid) => skid.life > 0);

  if (model.phase !== "racing") return;

  model.steer = currentSteer(model);
  const road = sampleAt(model.course.samples, model.s);
  const drifting = Math.abs(model.steer) > 0.45 && model.speed > 15 && Math.abs(model.x) < ROAD_HALF + 0.2;
  model.drift += ((drifting ? model.steer * 0.35 : 0) - model.drift) * Math.min(1, dt * 10);
  if (model.dragging) model.tapAge += dt;

  const target =
    model.bumpLife > 0 ? BUMP_SPEED : model.boostLife > 0 ? BOOST_SPEED : Math.abs(model.x) > ROAD_HALF ? OFFROAD_SPEED : BASE_SPEED;
  model.speed += (target - model.speed) * Math.min(1, dt * 3.2);

  if (model.steer !== 0) {
    model.vx += model.steer * STEER_AFTER.accel * dt;
    model.vx = Math.max(-STEER_AFTER.maxVx, Math.min(STEER_AFTER.maxVx, model.vx));
  } else {
    model.vx *= Math.exp(-STEER_AFTER.releaseDamp * dt);
    if (Math.abs(model.vx) < STEER_AFTER.settleVx) model.vx = 0;
    const assist = nearestAssistX(model.x);
    model.vx += (assist - model.x) * STEER_AFTER.centerPull * dt;
    model.vx = Math.max(-STEER_AFTER.centerMaxVx, Math.min(STEER_AFTER.centerMaxVx, model.vx));
  }
  model.x += model.vx * dt;
  model.x = Math.max(-ROAD_HALF - 0.38, Math.min(ROAD_HALF + 0.38, model.x));
  if (Math.abs(model.x) > ROAD_HALF) {
    model.vx *= Math.exp(-8 * dt);
    if (model.combo > 1 && Math.abs(model.x) > ROAD_HALF + 0.18) breakCombo(model);
  }

  model.heading += ((road.heading + model.drift * 0.28) - model.heading) * Math.min(1, dt * 10);
  model.s += model.speed * step;

  if (drifting && Math.random() < 0.7 / scale) {
    model.particles.push({
      x: road.center + model.x - model.drift * 0.2,
      y: 0.2,
      vx: -model.drift * 30,
      vy: 20,
      life: 0.4,
      max: 0.4,
      color: "rgba(255,253,246,0.8)",
      r: 3.4,
    });
    model.skids.push({ x: model.x, y: model.s, life: 1.6 });
  }
  if (model.boostLife > 0) {
    model.particles.push({
      x: road.center + model.x,
      y: 0.4,
      vx: (Math.random() - 0.5) * 40,
      vy: 50,
      life: 0.28,
      max: 0.28,
      color: LEMON,
      r: 2.6,
    });
  }

  for (const item of model.pickups) {
    if (item.kind === "traffic") item.s -= item.speed * dt;
    const dx = model.x - item.worldX;
    const ds = model.s - item.s;
    const radius = hazardRadius(item.kind);
    if (item.kind === "traffic" || item.kind === "cone" || item.kind === "log") {
      if (!item.near && Math.abs(ds) < 1.15 && Math.abs(dx) < radius + CAR_HALF_W + 0.38 && Math.abs(dx) > radius + CAR_HALF_W - 0.02) {
        item.near = true;
        const gained = scoreNearMiss(model.combo);
        addScore(model, gained);
        bumpCombo(model);
        model.nearMisses += 1;
        sfx.nearMiss();
        pop(model, road.center + model.x, 0, `NEAR MISS ×${model.combo}`, SKY, 17);
        burst(model, road.center + model.x, 0, SKY, 8, 70);
      }
      if (!item.taken && Math.abs(ds) < CAR_HALF_L + 0.28 && Math.abs(dx) < radius + CAR_HALF_W) {
        crash(model, item);
      }
    } else if (!item.taken && Math.abs(ds) < CAR_HALF_L + radius && Math.abs(dx) < radius + CAR_HALF_W) {
      if (item.kind === "gate") {
        if (Math.abs(dx) < 0.95) collect(model, item, drifting || Math.abs(model.drift) > 0.35);
        else item.taken = true;
      } else {
        collect(model, item, drifting);
      }
    }
  }

  model.hudDirty = true;
  if (model.s >= COURSE_LENGTH) {
    model.s = COURSE_LENGTH;
    finishRun(model);
  }
}

export function snapshot(model: SugarModel): SugarHud {
  const rank = rankFor(model.score);
  const remain = Math.max(0, COURSE_LENGTH - model.s);
  const bestLabel = model.best > 0 ? `Best ${model.best}` : "No best yet";
  const glyphs = shareGlyphs({
    gates: model.gates,
    nearMisses: model.nearMisses,
    sprinkles: model.sprinkles,
    bumps: model.bumps,
  });
  const title = model.mode === "daily" ? `SUGARLINE #${model.day}` : "SUGARLINE practice";
  const share = [ `${title} · ${model.score}`, glyphs, `${Math.round(model.s)} m · combo ×${model.bestCombo}`, `${SITE_URL}/games/sugarline` ].join("\n");
  return {
    mode: model.mode,
    phase: model.phase,
    scoreLabel: `${model.score}`,
    comboLabel: `×${model.combo}`,
    distLabel: `${Math.round(remain)} m`,
    speedLabel: `${Math.round(model.speed * 6.2)}`,
    hint: model.hint && model.phase !== "results",
    rank: rank.name,
    blurb: rank.blurb,
    totalLabel: `${model.score} pts`,
    bestLabel,
    newBest: model.newBest,
    distanceLabel: `${Math.round(model.s)} m`,
    comboBestLabel: `Best combo ×${model.bestCombo}`,
    share,
    lines: [
      `${countNoun(model.sprinkles, "sprinkle")} · ${countNoun(model.gates, "gate")} · ${countNoun(model.boosts, "boost")}`,
      `${countNoun(model.nearMisses, "near-miss", "near-misses")} · ${countNoun(model.bumps, "bump")}`,
    ],
  };
}

function viewUnit(w: number): number {
  return Math.max(58, Math.min(w * 0.22, 168));
}

function worldToScreen(
  model: SugarModel,
  s: number,
  x: number,
  w: number,
  h: number,
): { x: number; y: number; scale: number } {
  const cam = model.s - 7.5;
  const rel = s - cam;
  const horizon = h * 0.14;
  const near = h * 0.84;
  const t = Math.max(0, Math.min(1.15, rel / 28));
  const y = near - t * (near - horizon);
  const scale = 1.22 - t * 0.58;
  const unit = viewUnit(w);
  const road = sampleAt(model.course.samples, s);
  const cx =
    w * 0.5 +
    (x - road.center) * unit * scale +
    (road.center - sampleAt(model.course.samples, model.s).center) * unit * 0.38 * scale;
  return { x: cx, y, scale };
}

function drawCar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  heading: number,
  body: string,
  stripe: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading);
  ctx.scale(scale, scale);
  ctx.fillStyle = "rgba(27,21,48,0.22)";
  ctx.beginPath();
  ctx.ellipse(3, 10, 16, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = body;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  roundRect(ctx, -13, -22, 26, 40, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = stripe;
  ctx.fillRect(-13, -4, 26, 7);
  ctx.fillStyle = SKY;
  roundRect(ctx, -8, -16, 16, 10, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.fillRect(-15, -14, 4, 9);
  ctx.fillRect(11, -14, 4, 9);
  ctx.fillRect(-15, 8, 4, 9);
  ctx.fillRect(11, 8, 4, 9);
  ctx.restore();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawHint(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  const pulse = 0.55 + Math.sin(time * 4) * 0.2;
  ctx.fillStyle = `rgba(27,21,48,${0.22 + pulse * 0.08})`;
  ctx.fillRect(0, h * 0.2, w * 0.5, h * 0.58);
  ctx.fillRect(w * 0.5, h * 0.2, w * 0.5, h * 0.58);
  const title = Math.max(15, Math.min(28, w * 0.038));
  ctx.fillStyle = PAPER;
  ctx.font = uiFont(800, title);
  ctx.textAlign = "center";
  ctx.fillText("HOLD LEFT", w * 0.25, h * 0.4);
  ctx.fillText("HOLD RIGHT", w * 0.75, h * 0.4);
  const arrow = 8 + Math.sin(time * 5) * 5;
  const ay = h * 0.46;
  ctx.fillStyle = PAPER;
  ctx.beginPath();
  ctx.moveTo(w * 0.25 - 22 - arrow, ay);
  ctx.lineTo(w * 0.25 - 8 - arrow, ay - 9);
  ctx.lineTo(w * 0.25 - 8 - arrow, ay + 9);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w * 0.75 + 22 + arrow, ay);
  ctx.lineTo(w * 0.75 + 8 + arrow, ay - 9);
  ctx.lineTo(w * 0.75 + 8 + arrow, ay + 9);
  ctx.fill();
}

export function draw(model: SugarModel, ctx: CanvasRenderingContext2D, w: number, h: number) {
  const shakeX = model.shake ? (Math.random() - 0.5) * model.shake : 0;
  const shakeY = model.shake ? (Math.random() - 0.5) * model.shake : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);

  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#FFB3D0");
  sky.addColorStop(0.35, GRASS);
  sky.addColorStop(1, GRASS_DEEP);
  ctx.fillStyle = sky;
  ctx.fillRect(-8, -8, w + 16, h + 16);

  ctx.fillStyle = "rgba(255,243,214,0.55)";
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 97 + model.s * 8) % (w + 80)) - 40;
    ctx.beginPath();
    ctx.ellipse(cx, 36 + (i % 3) * 10, 34, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const cam = model.s - 7.5;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  for (let i = 18; i >= 0; i--) {
    const s0 = cam + i * 1.55;
    const s1 = s0 + 1.7;
    const a = worldToScreen(model, s0, sampleAt(model.course.samples, s0).center, w, h);
    const b = worldToScreen(model, s1, sampleAt(model.course.samples, s1).center, w, h);
    const unit = viewUnit(w);
    const halfA = ROAD_HALF * unit * 1.18 * a.scale;
    const halfB = ROAD_HALF * unit * 1.18 * b.scale;
    ctx.fillStyle = i % 2 === 0 ? ROAD : "#32243F";
    ctx.beginPath();
    ctx.moveTo(a.x - halfA, a.y);
    ctx.lineTo(a.x + halfA, a.y);
    ctx.lineTo(b.x + halfB, b.y);
    ctx.lineTo(b.x - halfB, b.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = ROAD_EDGE;
    ctx.lineWidth = 5 * a.scale;
    ctx.beginPath();
    ctx.moveTo(a.x - halfA, a.y);
    ctx.lineTo(b.x - halfB, b.y);
    ctx.moveTo(a.x + halfA, a.y);
    ctx.lineTo(b.x + halfB, b.y);
    ctx.stroke();
    if (i % 2 === 0) {
      ctx.strokeStyle = LEMON;
      ctx.lineWidth = 3 * a.scale;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    if (i % 3 === 0) {
      const candy = [DROP, MINT, LEMON, SKY][i % 4]!;
      ctx.fillStyle = candy;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(a.x - halfA - 16 * a.scale, a.y, 6 * a.scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(a.x + halfA + 16 * a.scale, a.y, 6 * a.scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  for (const skid of model.skids) {
    const p = worldToScreen(model, skid.y, sampleAt(model.course.samples, skid.y).center + skid.x, w, h);
    ctx.fillStyle = `rgba(27,21,48,${Math.max(0, skid.life / 1.6) * 0.28})`;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 7 * p.scale, 3 * p.scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const visible = model.pickups
    .filter((item) => item.s > cam - 2 && item.s < cam + 30)
    .sort((a, b) => b.s - a.s);

  for (const item of visible) {
    if (item.taken && item.kind !== "traffic") continue;
    const road = sampleAt(model.course.samples, item.s);
    const p = worldToScreen(model, item.s, road.center + item.worldX, w, h);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.scale * (viewUnit(w) / 52), p.scale * (viewUnit(w) / 52));
    if (item.kind === "sprinkle" && !item.taken) {
      ctx.fillStyle = item.color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (item.kind === "gate" && !item.taken) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.fillStyle = item.color;
      ctx.fillRect(-34, -8, 10, 22);
      ctx.fillRect(24, -8, 10, 22);
      ctx.strokeRect(-34, -8, 10, 22);
      ctx.strokeRect(24, -8, 10, 22);
      ctx.fillStyle = PAPER;
      ctx.fillRect(-24, -10, 48, 8);
      ctx.strokeRect(-24, -10, 48, 8);
      ctx.fillStyle = DROP;
      ctx.fillRect(-18, -10, 8, 8);
      ctx.fillRect(-2, -10, 8, 8);
      ctx.fillRect(14, -10, 8, 8);
    } else if (item.kind === "boost" && !item.taken) {
      ctx.fillStyle = LEMON;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(12, 8);
      ctx.lineTo(-12, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (item.kind === "cone" && !item.taken) {
      ctx.fillStyle = TANGERINE;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(10, 10);
      ctx.lineTo(-10, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (item.kind === "log" && !item.taken) {
      ctx.fillStyle = "#7A3E2E";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      roundRect(ctx, -16, -7, 32, 14, 6);
      ctx.fill();
      ctx.stroke();
    } else if (item.kind === "traffic") {
      drawCar(ctx, 0, 0, 0.92, 0, item.color, PAPER);
    }
    ctx.restore();
  }

  const carRoad = sampleAt(model.course.samples, model.s);
  const car = worldToScreen(model, model.s, carRoad.center + model.x, w, h);
  if (model.invuln <= 0 || Math.floor(model.time * 16) % 2 === 0) {
    drawCar(ctx, car.x, car.y, car.scale * (viewUnit(w) / 50), model.heading, LEMON, DROP);
  }

  for (const particle of model.particles) {
    const p = worldToScreen(model, model.s + particle.y, particle.x, w, h);
    ctx.globalAlpha = Math.max(0, particle.life / particle.max);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, particle.r * p.scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.textAlign = "center";
  for (const floater of model.floaters) {
    const p = worldToScreen(model, model.s + floater.y, floater.x, w, h);
    ctx.globalAlpha = Math.max(0, floater.life / floater.max);
    ctx.font = uiFont(800, floater.size);
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.fillStyle = floater.color;
    ctx.strokeText(floater.text, p.x, p.y - 28);
    ctx.fillText(floater.text, p.x, p.y - 28);
    ctx.globalAlpha = 1;
  }

  if (model.s > COURSE_LENGTH - 36) {
    const finish = worldToScreen(model, COURSE_LENGTH, sampleAt(model.course.samples, COURSE_LENGTH).center, w, h);
    ctx.fillStyle = PAPER;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fillRect(finish.x - 70 * finish.scale, finish.y - 10, 140 * finish.scale, 16);
    ctx.strokeRect(finish.x - 70 * finish.scale, finish.y - 10, 140 * finish.scale, 16);
    ctx.fillStyle = INK;
    ctx.font = uiFont(800, 14);
    ctx.fillText("FINISH", finish.x, finish.y + 3);
  }

  if (model.hint && model.phase !== "results") drawHint(ctx, w, h, model.time);

  ctx.restore();
}
