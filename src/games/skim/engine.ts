import { sfx } from "@/lib/audio";
import { uiFont, motionScale } from "@/lib/canvas";
import { dailyIndex, hashSeed, mulberry32, utcDateKey } from "@/lib/daily";
import { SITE_URL } from "@/lib/site";
import {
  LAUNCH_Y,
  SHORE_X,
  type Sample,
  type ThrowSim,
  anglePowerToVelocity,
  pullToVelocity,
  rankFor,
  sampleAt,
  scoreThrow,
  simulateThrow,
} from "@/lib/skim-physics";
import { readNumber, writeNumber } from "@/lib/storage";

export type SkimMode = "daily" | "practice";

type Target = {
  kind: "lily" | "duck" | "buoy";
  x: number;
  r: number;
  hit: boolean;
  flee: number;
};

type Ripple = { x: number; age: number; coral: boolean };
type Drop = { x: number; y: number; vx: number; vy: number; life: number };
type Floater = { x: number; y: number; text: string; life: number };
type ThrowRecord = { skips: number; meters: number; points: number };

export type SkimHud = {
  mode: SkimMode;
  phase: "aim" | "flight" | "results";
  stoneLabel: string;
  scoreLabel: string;
  lastLabel: string;
  hint: string;
  rank: string;
  blurb: string;
  share: string;
  bestLabel: string;
  showShare: boolean;
};

type Layout = {
  zoom: number;
  water: number;
  originX: number;
  cam: number;
  w: number;
  h: number;
};

export type SkimModel = {
  mode: SkimMode;
  dateKey: string;
  day: number;
  targets: Target[];
  throws: ThrowRecord[];
  phase: "aim" | "flight" | "results";
  dragging: boolean;
  pointer: { x: number; y: number } | null;
  keyAim: { angle: number; power: number } | null;
  flight: { sim: ThrowSim; t: number; dur: number; fired: number } | null;
  ripples: Ripple[];
  drops: Drop[];
  floaters: Floater[];
  time: number;
  best: number;
  hudDirty: boolean;
  layout: Layout | null;
  preview: ThrowSim | null;
};

const KINDS = ["buoy", "duck", "lily", "buoy", "lily"] as const;

function makeCourse(seed: number): Target[] {
  const rand = mulberry32(seed);
  let x = 250;
  return KINDS.map((kind) => {
    x += 155 + rand() * 180;
    const r = kind === "duck" ? 36 : kind === "buoy" ? 28 : 46;
    return { kind, x, r, hit: false, flee: 0 };
  });
}

export function createSkim(mode: SkimMode = "daily"): SkimModel {
  const dateKey = utcDateKey();
  const seed =
    mode === "daily"
      ? hashSeed(`skim:${dateKey}`)
      : hashSeed(`skim:practice:${Date.now()}:${Math.random()}`);
  const bestKey = mode === "daily" ? `playdrop-skim-${dateKey}` : "playdrop-skim-practice";
  return {
    mode,
    dateKey,
    day: Math.max(1, dailyIndex(dateKey)),
    targets: makeCourse(seed),
    throws: [],
    phase: "aim",
    dragging: false,
    pointer: null,
    keyAim: null,
    flight: null,
    ripples: [],
    drops: [],
    floaters: [],
    time: 0,
    best: readNumber(bestKey) ?? 0,
    hudDirty: true,
    layout: null,
    preview: null,
  };
}

export function replaceSkim(model: SkimModel, mode: SkimMode) {
  Object.assign(model, createSkim(mode));
  model.hudDirty = true;
}

function totalPoints(model: SkimModel): number {
  return model.throws.reduce((sum, item) => sum + item.points, 0);
}

export function snapshot(model: SkimModel): SkimHud {
  const total = totalPoints(model);
  const last = model.throws[model.throws.length - 1];
  const finished = model.phase === "results";
  const shown = model.mode === "daily" ? model.throws : model.throws.slice(-3);
  const lines = shown.map((item) =>
    item.skips <= 0 ? "💧" : `🪨${"〰️".repeat(Math.min(8, item.skips))}`,
  );
  const share = [
    model.mode === "daily" ? `SKIM #${model.day}` : "SKIM practice",
    ...lines,
    model.mode === "daily" ? rankFor(total).name : `${last?.skips ?? 0} skips`,
    `${SITE_URL}/games/skim`,
  ]
    .filter((line) => line.length > 0)
    .join("\n");
  const stoneNumber =
    model.mode === "daily"
      ? Math.min(3, model.throws.length + (finished ? 0 : 1))
      : model.throws.length + 1;
  return {
    mode: model.mode,
    phase: model.phase,
    stoneLabel: model.mode === "daily" ? `Stone ${stoneNumber} of 3` : "Practice",
    scoreLabel: model.mode === "daily" ? `${total} pts` : `Best throw ${model.best}`,
    lastLabel: last
      ? `${last.skips} skip${last.skips === 1 ? "" : "s"} · ${last.meters.toFixed(1)} m · ${last.points}`
      : "Three stones. Shallow wins.",
    hint:
      model.phase === "flight"
        ? "In the air"
        : model.phase === "results"
          ? ""
          : model.dragging || model.keyAim
            ? "Release to throw"
            : "Pull back from the stone",
    rank: finished ? rankFor(total).name : "",
    blurb: finished ? rankFor(total).blurb : "",
    share,
    bestLabel: model.best > 0 ? `Best ${model.best}` : "",
    showShare: finished || (model.mode === "practice" && model.throws.length > 0),
  };
}

function layoutFor(model: SkimModel, w: number, h: number): Layout {
  const zoom = Math.max(0.55, Math.min(1.15, Math.min(w / 920, h / 560)));
  const water = h * 0.58;
  let cam = -80;
  if (model.phase === "flight" && model.flight) {
    const point = sampleAt(model.flight.sim.samples, model.flight.t);
    cam = point.x - (w * 0.32) / zoom;
  }
  return { zoom, water, originX: 28, cam, w, h };
}

function toScreen(layout: Layout, x: number, y: number) {
  return {
    sx: layout.originX + (x - layout.cam) * layout.zoom,
    sy: layout.water + y * layout.zoom,
  };
}

function toWorld(layout: Layout, sx: number, sy: number) {
  return {
    x: (sx - layout.originX) / layout.zoom + layout.cam,
    y: (sy - layout.water) / layout.zoom,
  };
}

function aimVelocity(model: SkimModel): { vx: number; vy: number } | null {
  if (model.dragging && model.pointer) {
    return pullToVelocity(model.pointer.x, model.pointer.y - LAUNCH_Y);
  }
  if (model.keyAim) return anglePowerToVelocity(model.keyAim.angle, model.keyAim.power);
  return null;
}

function launch(model: SkimModel) {
  if (model.phase !== "aim") return;
  const velocity = aimVelocity(model);
  model.dragging = false;
  model.pointer = null;
  if (!velocity || velocity.vx < 60) {
    model.hudDirty = true;
    return;
  }
  const sim = simulateThrow(velocity.vx, velocity.vy, model.targets);
  const dur = sim.samples[sim.samples.length - 1]?.t ?? 0.2;
  model.flight = { sim, t: 0, dur: Math.max(0.2, dur), fired: 0 };
  model.phase = "flight";
  model.preview = null;
  model.hudDirty = true;
}

function finishFlight(model: SkimModel) {
  const sim = model.flight?.sim;
  model.flight = null;
  if (!sim) return;
  const scored = scoreThrow(sim);
  model.throws.push({
    skips: sim.skips,
    meters: scored.meters,
    points: scored.points,
  });
  for (const index of sim.bonuses) {
    const target = model.targets[index];
    if (!target) continue;
    target.hit = true;
    target.flee = 0.01;
  }
  if (model.mode === "daily" && model.throws.length >= 3) {
    model.phase = "results";
    const total = totalPoints(model);
    if (total >= model.best) {
      model.best = total;
      writeNumber(`playdrop-skim-${model.dateKey}`, total);
    }
  } else {
    model.phase = "aim";
    model.keyAim = null;
    if (model.mode === "practice" && scored.points >= model.best) {
      model.best = scored.points;
      writeNumber("playdrop-skim-practice", scored.points);
    }
  }
  model.hudDirty = true;
}

function spawnSkip(model: SkimModel, sample: Sample, skipNumber: number) {
  model.ripples.push({ x: sample.x, age: 0, coral: false });
  model.floaters.push({
    x: sample.x,
    y: -18,
    text: `${skipNumber}`,
    life: 0.8,
  });
  for (let i = 0; i < 7; i++) {
    model.drops.push({
      x: sample.x + (Math.random() - 0.5) * 16,
      y: -2,
      vx: (Math.random() - 0.35) * 90,
      vy: -90 - Math.random() * 160,
      life: 0.45 + Math.random() * 0.15,
    });
  }
  sfx.plip(skipNumber);
}

export function tick(model: SkimModel, dt: number) {
  model.time += dt;
  for (const target of model.targets) {
    if (target.hit && target.flee < 1) target.flee = Math.min(1, target.flee + dt * 1.6);
  }
  model.ripples = model.ripples.filter((ripple) => {
    ripple.age += dt;
    return ripple.age < 1.25;
  });
  model.drops = model.drops.filter((drop) => {
    drop.vy += 1100 * dt;
    drop.x += drop.vx * dt;
    drop.y += drop.vy * dt;
    drop.life -= dt;
    return drop.life > 0 && drop.y < 30;
  });
  model.floaters = model.floaters.filter((floater) => {
    floater.y -= 22 * dt;
    floater.life -= dt;
    return floater.life > 0;
  });
  if (!model.flight) return;
  model.flight.t = Math.min(model.flight.dur, model.flight.t + dt * motionScale());
  const samples = model.flight.sim.samples;
  while (model.flight && model.flight.fired < samples.length && samples[model.flight.fired].t <= model.flight.t) {
    const sample = samples[model.flight.fired];
    if (sample.event === "skip") {
      const skipNumber = samples
        .slice(0, model.flight.fired + 1)
        .filter((item) => item.event === "skip").length;
      spawnSkip(model, sample, skipNumber);
    } else if (sample.event === "plunk") {
      model.ripples.push({ x: sample.x, age: 0, coral: true });
      sfx.plunk();
    }
    model.flight.fired += 1;
  }
  if (model.flight && model.flight.t >= model.flight.dur - 0.0001) finishFlight(model);
}

export function pointerDown(
  model: SkimModel,
  canvas: HTMLCanvasElement,
  clientX: number,
  clientY: number,
  button: number,
) {
  if (button !== 0 || model.phase !== "aim") return;
  sfx.unlock();
  const rect = canvas.getBoundingClientRect();
  model.layout = layoutFor(model, rect.width, rect.height);
  model.dragging = true;
  model.keyAim = null;
  model.pointer = toWorld(model.layout, clientX - rect.left, clientY - rect.top);
  model.hudDirty = true;
}

export function pointerMove(
  model: SkimModel,
  canvas: HTMLCanvasElement,
  clientX: number,
  clientY: number,
) {
  if (!model.dragging || !model.layout) return;
  const rect = canvas.getBoundingClientRect();
  model.pointer = toWorld(model.layout, clientX - rect.left, clientY - rect.top);
}

export function pointerUp(model: SkimModel) {
  if (!model.dragging) return;
  launch(model);
}

export function onKeyDown(model: SkimModel, event: KeyboardEvent) {
  if (model.phase === "results") return;
  if (
    event.code === "ArrowLeft" ||
    event.code === "ArrowRight" ||
    event.code === "ArrowUp" ||
    event.code === "ArrowDown"
  ) {
    event.preventDefault();
    sfx.unlock();
    if (!model.keyAim) model.keyAim = { angle: (22 * Math.PI) / 180, power: 0.8 };
    model.dragging = false;
    if (event.code === "ArrowUp") model.keyAim.angle = Math.min(1.2, model.keyAim.angle + 0.045);
    if (event.code === "ArrowDown") model.keyAim.angle = Math.max(0.08, model.keyAim.angle - 0.045);
    if (event.code === "ArrowRight") model.keyAim.power = Math.min(1, model.keyAim.power + 0.05);
    if (event.code === "ArrowLeft") model.keyAim.power = Math.max(0.25, model.keyAim.power - 0.05);
    model.hudDirty = true;
  }
  if (event.code === "Space" && model.phase === "aim") {
    event.preventDefault();
    if (event.repeat) return;
    sfx.unlock();
    if (!model.keyAim) model.keyAim = { angle: (22 * Math.PI) / 180, power: 0.84 };
    launch(model);
  }
}

export function draw(model: SkimModel, ctx: CanvasRenderingContext2D, w: number, h: number) {
  const layout = layoutFor(model, w, h);
  model.layout = layout;
  if (model.phase === "aim") {
    const velocity = aimVelocity(model);
    model.preview = velocity ? simulateThrow(velocity.vx, velocity.vy, model.targets) : null;
  }

  const sky = ctx.createLinearGradient(0, 0, 0, layout.water);
  sky.addColorStop(0, "#F6C7A1");
  sky.addColorStop(1, "#FBEEDC");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = "#F28C6B";
  ctx.beginPath();
  ctx.arc(w * 0.78, layout.water * 0.28, Math.min(42, w * 0.06), 0, Math.PI * 2);
  ctx.fill();

  const shore = toScreen(layout, SHORE_X, 0);
  ctx.save();
  ctx.beginPath();
  ctx.rect(shore.sx, 0, w - shore.sx, h);
  ctx.clip();
  ctx.fillStyle = "#E7B08A";
  ctx.beginPath();
  ctx.moveTo(shore.sx, layout.water - 8);
  for (let x = shore.sx; x <= w; x += 10) {
    const y = layout.water - 26 - Math.sin(x * 0.012 + 0.6) * 12 - Math.sin(x * 0.021) * 5;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, layout.water);
  ctx.lineTo(shore.sx, layout.water);
  ctx.fill();
  ctx.restore();

  const lake = ctx.createLinearGradient(0, layout.water, 0, h);
  lake.addColorStop(0, "#1F6F78");
  lake.addColorStop(1, "#0F3D47");
  ctx.fillStyle = lake;
  ctx.fillRect(0, layout.water, w, h - layout.water);

  ctx.strokeStyle = "rgba(251,238,220,0.2)";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    for (let x = 0; x <= w; x += 12) {
      const y = layout.water + 22 + i * (h * 0.055) + Math.sin(x * 0.02 + model.time * 0.9 + i) * 2.4;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const deckY = toScreen(layout, 0, LAUNCH_Y).sy + 10 * layout.zoom;
  ctx.fillStyle = "#C9896A";
  for (let x = 16; x < shore.sx - 10; x += 34) {
    ctx.fillRect(x, layout.water - 4, 7, h - layout.water);
  }
  ctx.fillStyle = "#E8C7A4";
  ctx.fillRect(0, deckY, shore.sx, h - deckY);
  ctx.fillStyle = "#A86B4E";
  ctx.fillRect(0, deckY, shore.sx, 7);
  ctx.strokeStyle = "#171A1D";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, deckY);
  ctx.lineTo(shore.sx, deckY);
  ctx.lineTo(shore.sx, h);
  ctx.stroke();

  for (const target of model.targets) drawTarget(ctx, layout, target, model.time);
  for (const ripple of model.ripples) {
    const p = toScreen(layout, ripple.x, 0);
    const radius = (8 + ripple.age * 70) * layout.zoom;
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, radius, radius * 0.36, 0, 0, Math.PI * 2);
    ctx.strokeStyle = ripple.coral
      ? `rgba(242,140,107,${1 - ripple.age})`
      : `rgba(233,180,76,${1 - ripple.age})`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  if (model.preview && model.phase === "aim") {
    const color = model.preview.skips > 0 ? "#E9B44C" : "#F28C6B";
    ctx.fillStyle = color;
    model.preview.samples.forEach((sample, index) => {
      if (sample.event === "plunk") return;
      if (index % 4 !== 0) return;
      const p = toScreen(layout, sample.x, sample.y);
      if (p.sx < -20 || p.sx > w + 20) return;
      ctx.globalAlpha = 0.35 + (index / model.preview!.samples.length) * 0.65;
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  const launch = toScreen(layout, 0, LAUNCH_Y);
  const forkTop = toScreen(layout, -22, LAUNCH_Y - 22);
  const forkBot = toScreen(layout, -22, LAUNCH_Y + 16);
  const post = toScreen(layout, -22, LAUNCH_Y);
  ctx.strokeStyle = "#171A1D";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(post.sx, deckY);
  ctx.lineTo(forkTop.sx, forkTop.sy);
  ctx.moveTo(post.sx, deckY);
  ctx.lineTo(forkBot.sx, forkBot.sy);
  ctx.stroke();

  let stone = launch;
  if (model.phase === "flight" && model.flight) {
    const point = sampleAt(model.flight.sim.samples, model.flight.t);
    stone = toScreen(layout, point.x, point.y);
  }
  const bandEnd = model.dragging && model.pointer ? toScreen(layout, model.pointer.x, model.pointer.y) : stone;
  ctx.strokeStyle = "#E9B44C";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(forkTop.sx, forkTop.sy);
  ctx.lineTo(bandEnd.sx, bandEnd.sy);
  ctx.moveTo(forkBot.sx, forkBot.sy);
  ctx.lineTo(bandEnd.sx, bandEnd.sy);
  ctx.stroke();

  for (const drop of model.drops) {
    const p = toScreen(layout, drop.x, drop.y);
    ctx.fillStyle = `rgba(251,238,220,${Math.max(0, drop.life * 2)})`;
    ctx.fillRect(p.sx, p.sy, 2.5, 2.5);
  }

  ctx.fillStyle = "#2A2422";
  ctx.beginPath();
  ctx.ellipse(stone.sx, stone.sy, 9 * layout.zoom, 7 * layout.zoom, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FBEEDC";
  ctx.beginPath();
  ctx.ellipse(stone.sx - 2, stone.sy - 2, 3, 2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#171A1D";
  ctx.font = uiFont(700, 16);
  ctx.textAlign = "center";
  for (const floater of model.floaters) {
    const p = toScreen(layout, floater.x, floater.y);
    ctx.globalAlpha = Math.max(0, floater.life);
    ctx.fillText(floater.text, p.sx, p.sy);
  }
  ctx.globalAlpha = 1;
}

function drawTarget(
  ctx: CanvasRenderingContext2D,
  layout: Layout,
  target: Target,
  time: number,
) {
  const bob = Math.sin(time * 2 + target.x * 0.01) * 3;
  const p = toScreen(layout, target.x + target.flee * 70, 0);
  p.sy = layout.water + 8 + bob;
  const z = layout.zoom;
  if (target.kind === "lily") {
    ctx.fillStyle = target.hit ? "#E9B44C" : "#2F6A4E";
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, target.r * z * 0.7, target.r * z * 0.28, 0, 0.4, Math.PI * 2 - 0.2);
    ctx.fill();
    ctx.strokeStyle = "#171A1D";
    ctx.lineWidth = 2;
    ctx.stroke();
    return;
  }
  if (target.kind === "buoy") {
    ctx.fillStyle = "#E9B44C";
    ctx.beginPath();
    ctx.arc(p.sx, p.sy, 11 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#F28C6B";
    ctx.fillRect(p.sx - 11 * z, p.sy - 3 * z, 22 * z, 6 * z);
    ctx.strokeStyle = "#171A1D";
    ctx.lineWidth = 2;
    ctx.stroke();
    return;
  }
  ctx.save();
  ctx.translate(p.sx, p.sy - target.flee * 16);
  ctx.fillStyle = target.hit ? "#F28C6B" : "#E9B44C";
  ctx.beginPath();
  ctx.ellipse(0, 0, 16 * z, 8 * z, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(10 * z, -7 * z, 5.5 * z, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#F28C6B";
  ctx.beginPath();
  ctx.moveTo(14 * z, -7 * z);
  ctx.lineTo(22 * z, -4 * z);
  ctx.lineTo(14 * z, -2 * z);
  ctx.fill();
  ctx.fillStyle = "#171A1D";
  ctx.beginPath();
  ctx.arc(12 * z, -8 * z, 1.3 * z, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function downloadPostcard(model: SkimModel) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = "#FBF8F3";
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.strokeStyle = "#171A1D";
  ctx.lineWidth = 8;
  ctx.strokeRect(36, 36, 1008, 1278);
  ctx.fillStyle = "#171A1D";
  ctx.font = uiFont(600, 28);
  ctx.fillText("PLAYDROP", 84, 120);
  ctx.font = uiFont(700, 120, true);
  ctx.fillText("SKIM", 84, 250);
  ctx.font = uiFont(500, 32);
  ctx.fillText(`Day ${model.day}  ·  ${model.dateKey}`, 88, 310);
  const panelY = 380;
  const sky = ctx.createLinearGradient(0, panelY, 0, panelY + 460);
  sky.addColorStop(0, "#F6C7A1");
  sky.addColorStop(0.46, "#FBEEDC");
  sky.addColorStop(0.46, "#1F6F78");
  sky.addColorStop(1, "#0F3D47");
  ctx.fillStyle = sky;
  ctx.fillRect(84, panelY, 912, 520);
  ctx.fillStyle = "#F28C6B";
  ctx.beginPath();
  ctx.arc(860, panelY + 90, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#E9B44C";
  ctx.lineWidth = 6;
  ctx.setLineDash([4, 14]);
  model.throws.slice(0, 3).forEach((item, index) => {
    const y = panelY + 250 - index * 28;
    ctx.beginPath();
    ctx.moveTo(140, y + 40);
    const hops = Math.max(1, item.skips);
    for (let hop = 1; hop <= hops; hop++) {
      const x = 140 + hop * (70 + item.meters);
      ctx.quadraticCurveTo(x - 40, y - 30 - hop * 8, Math.min(930, x), y + 20);
    }
    ctx.stroke();
  });
  ctx.setLineDash([]);
  const total = totalPoints(model);
  const rank = model.phase === "results" ? rankFor(total) : rankFor(model.best);
  ctx.fillStyle = "#171A1D";
  ctx.font = uiFont(700, 64, true);
  ctx.fillText(rank.name, 84, 1020);
  ctx.font = uiFont(500, 32);
  ctx.fillText(snapshot(model).share.split("\n").slice(1, 4).join("   "), 84, 1090);
  ctx.fillText(`${SITE_URL.replace("https://", "")}/games/skim`, 84, 1220);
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
