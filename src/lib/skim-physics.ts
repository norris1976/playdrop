/**
 * Real-time side-view stone skip.
 * World y grows downward. Water is y = 0. Air is negative.
 * The shore / pier edge is x < SHORE_X. Stones leave the sling at the origin.
 */

import { mulberry32 } from "@/lib/daily";

export const SHORE_X = 64;
export const LAUNCH_X = 0;
export const LAUNCH_Y = -44;

export const GRAVITY = 920;
export const STEP_DT = 1 / 120;
export const MIN_PULL = 16;
export const MAX_PULL = 135;
export const MIN_SPEED = 460;
export const MAX_SPEED = 1480;
export const MIN_ANGLE = (-12 * Math.PI) / 180;
export const MAX_ANGLE = (58 * Math.PI) / 180;
export const MAX_SKIPS = 20;
export const PX_PER_METER = 72;
/** Horizontal acceleration per unit of wind (−14…+14) while the stone is airborne. */
export const WIND_ACCEL = 14;

export type SkipQuality = "auto" | "good" | "perfect";
export type ArcTone = "flat" | "play" | "steep";
export type TargetKind = "buoy" | "lily" | "duck" | "gust";

export type Stone = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  skips: number;
};

export type Impact = {
  kind: "skip" | "plunk";
  x: number;
  incidence: number;
  speed: number;
  /** 1-based skip index when kind is "skip"; unchanged count on a plunk. */
  skip: number;
};

export type Sample = {
  t: number;
  x: number;
  y: number;
  event?: "skip" | "plunk";
};

export type TargetSpec = { x: number; r: number };

export type ThrowSim = {
  samples: Sample[];
  skips: number;
  distance: number;
  bonuses: number[];
  plunked: boolean;
  impacts: number[];
};

export type LakeTarget = {
  kind: TargetKind;
  x: number;
  r: number;
  points: number;
};

export type LaunchPreview = {
  samples: { x: number; y: number }[];
  incidence: number;
  speed: number;
  vx: number;
  canSkip: boolean;
  tone: ArcTone;
};

const POINTS: Record<TargetKind, number> = {
  buoy: 50,
  lily: 40,
  duck: 75,
  gust: 60,
};

const RADIUS: Record<TargetKind, number> = {
  buoy: 44,
  lily: 54,
  duck: 46,
  gust: 55,
};

export function formatWind(wind: number): string {
  if (wind === 0) return "CALM";
  if (wind > 0) return `→ +${wind}`;
  return `← ${wind}`;
}

/** Deterministic daily wind in −14…+14, derived from the lake seed. */
export function windFromSeed(seed: number): number {
  return (seed % 29) - 14;
}

export function createLake(seed: number): { wind: number; targets: LakeTarget[] } {
  const rand = mulberry32(seed);
  const gustCount = rand() < 0.5 ? 1 : 2;
  const palette: TargetKind[] = ["buoy", "lily", "duck"];
  const kinds: TargetKind[] = [];
  for (let i = 0; i < 7; i++) kinds.push(palette[Math.floor(rand() * palette.length)]!);
  const gustAt = new Set<number>();
  while (gustAt.size < gustCount) gustAt.add(Math.floor(rand() * 7));
  for (const index of gustAt) kinds[index] = "gust";

  const start = 340;
  const end = 4200;
  const targets: LakeTarget[] = [];
  for (let i = 0; i < 7; i++) {
    const band0 = start + ((end - start) * i) / 7;
    const band1 = start + ((end - start) * (i + 1)) / 7;
    const kind = kinds[i]!;
    targets.push({
      kind,
      x: band0 + (band1 - band0) * (0.24 + rand() * 0.52),
      r: RADIUS[kind],
      points: POINTS[kind],
    });
  }
  return { wind: windFromSeed(seed), targets };
}

export function pullToVelocity(dx: number, dy: number): { vx: number; vy: number } | null {
  const dist = Math.hypot(dx, dy);
  if (!(dist >= MIN_PULL)) return null;
  const capped = Math.min(dist, MAX_PULL);
  const launchX = -dx;
  const launchY = -dy;
  let angle = Math.atan2(-launchY, launchX);
  if (angle > Math.PI) angle -= Math.PI * 2;
  if (angle < -Math.PI) angle += Math.PI * 2;
  angle = Math.max(MIN_ANGLE, Math.min(MAX_ANGLE, angle));
  const t = (capped - MIN_PULL) / (MAX_PULL - MIN_PULL);
  const speed = MIN_SPEED + t * (MAX_SPEED - MIN_SPEED);
  return velocityAt(angle, speed);
}

/**
 * Keyboard / legacy helper. Power is 0…1 across the launch-speed range.
 * Angle is not clamped here so a deliberately steep test throw can plunk.
 */
export function anglePowerToVelocity(angleRad: number, power: number): { vx: number; vy: number } {
  const p = Math.max(0, Math.min(1, power));
  const speed = MIN_SPEED + p * (MAX_SPEED - MIN_SPEED);
  return velocityAt(angleRad, speed);
}

function velocityAt(angleRad: number, speed: number): { vx: number; vy: number } {
  return {
    vx: Math.cos(angleRad) * speed,
    vy: -Math.sin(angleRad) * speed,
  };
}

export function classifyEntry(
  vx: number,
  vy: number,
  skips: number,
  x: number,
): { canSkip: boolean; incidence: number; speed: number } {
  const speed = Math.hypot(vx, vy);
  const incidence = Math.atan2(vy, Math.max(80, vx));
  const maxAngle = Math.max(0.38, 0.8 - skips * 0.022);
  const minSpeed = 160 + skips * 16;
  const canSkip =
    x >= SHORE_X && vx > 85 && incidence < maxAngle && speed > minSpeed && skips < MAX_SKIPS;
  return { canSkip, incidence, speed };
}

export function arcTone(canSkip: boolean, incidence: number): ArcTone {
  if (!canSkip) return "steep";
  if (incidence < (20 * Math.PI) / 180) return "flat";
  return "play";
}

export function integrateStone(stone: Stone, dt: number, wind: number) {
  if (stone.y < 0) stone.vx += wind * WIND_ACCEL * dt;
  stone.vy += GRAVITY * dt;
  stone.x += stone.vx * dt;
  stone.y += stone.vy * dt;
}

/** One fixed 1/120s step. Mutates `stone`. Returns an impact when water is met. */
export function stepStone(stone: Stone, dt: number, wind: number, quality: SkipQuality = "auto"): Impact | null {
  integrateStone(stone, dt, wind);
  if (!(stone.y >= 0 && stone.vy > 0)) return null;
  const info = classifyEntry(stone.vx, stone.vy, stone.skips, stone.x);
  const x = stone.x;
  stone.y = 0;
  if (!info.canSkip) {
    stone.vy *= 0.15;
    return { kind: "plunk", x, incidence: info.incidence, speed: info.speed, skip: stone.skips };
  }
  const incomingVy = stone.vy;
  stone.skips += 1;
  if (quality === "perfect") {
    stone.vx *= 0.95;
    stone.vy = -Math.max(Math.abs(incomingVy) * 0.91, 90);
  } else if (quality === "good") {
    stone.vx *= 0.9;
    stone.vy = -Math.max(Math.abs(incomingVy) * 0.86, 76);
  } else {
    stone.vx *= 0.85;
    stone.vy = -Math.max(Math.abs(incomingVy) * 0.8, 62);
  }
  stone.y = -0.45;
  return { kind: "skip", x, incidence: info.incidence, speed: info.speed, skip: stone.skips };
}

/**
 * Lily pads spring the stone up. Sunbeam currents surge it forward.
 * The kick always lands, including an untouched skip. A timed tap kicks harder.
 */
export function applyTargetBoost(stone: Stone, kind: TargetKind, quality: SkipQuality) {
  if (kind === "lily") stone.vy *= quality === "auto" ? 1.15 : 1.22;
  if (kind === "gust") stone.vx += quality === "auto" ? 120 : 175;
}

export function predictEntry(
  stone: Stone,
  wind: number,
): { t: number; x: number; incidence: number; speed: number; vx: number; vy: number } | null {
  const ghost: Stone = { ...stone };
  const limit = Math.ceil(5 / STEP_DT);
  for (let i = 1; i <= limit; i++) {
    integrateStone(ghost, STEP_DT, wind);
    if (ghost.y >= 0 && ghost.vy > 0) {
      const info = classifyEntry(ghost.vx, ghost.vy, ghost.skips, ghost.x);
      return {
        t: i * STEP_DT,
        x: ghost.x,
        incidence: info.incidence,
        speed: info.speed,
        vx: ghost.vx,
        vy: ghost.vy,
      };
    }
    if (ghost.x > 9000 || ghost.x < -800) return null;
  }
  return null;
}

/** First hop only — the arc must not spoil the rest of the skip chain. */
export function previewLaunch(vx0: number, vy0: number, wind: number): LaunchPreview {
  const stone: Stone = { x: LAUNCH_X, y: LAUNCH_Y, vx: vx0, vy: vy0, skips: 0 };
  const samples: { x: number; y: number }[] = [{ x: stone.x, y: stone.y }];
  const limit = Math.ceil(4 / STEP_DT);
  for (let i = 0; i < limit; i++) {
    integrateStone(stone, STEP_DT, wind);
    if (i % 2 === 0) samples.push({ x: stone.x, y: Math.min(stone.y, 0) });
    if (stone.y >= 0 && stone.vy > 0) {
      const info = classifyEntry(stone.vx, stone.vy, 0, stone.x);
      samples.push({ x: stone.x, y: 0 });
      return {
        samples,
        incidence: info.incidence,
        speed: info.speed,
        vx: stone.vx,
        canSkip: info.canSkip,
        tone: arcTone(info.canSkip, info.incidence),
      };
    }
  }
  return {
    samples,
    incidence: Math.PI / 2,
    speed: 0,
    vx: stone.vx,
    canSkip: false,
    tone: "steep",
  };
}

export function simulateThrow(vx0: number, vy0: number, targets: TargetSpec[] = [], wind = 0): ThrowSim {
  const stone: Stone = { x: LAUNCH_X, y: LAUNCH_Y, vx: vx0, vy: vy0, skips: 0 };
  const samples: Sample[] = [{ t: 0, x: stone.x, y: stone.y }];
  const bonuses: number[] = [];
  const impacts: number[] = [];
  const claimed = new Set<number>();
  let t = 0;
  let plunked = false;
  const limit = Math.ceil(24 / STEP_DT);

  for (let i = 0; i < limit; i++) {
    const impact = stepStone(stone, STEP_DT, wind, "auto");
    t += STEP_DT;
    if (impact) {
      impacts.push(impact.incidence);
      if (impact.kind === "skip") {
        samples.push({ t, x: impact.x, y: 0, event: "skip" });
        targets.forEach((target, index) => {
          if (claimed.has(index)) return;
          if (Math.abs(target.x - impact.x) <= target.r) {
            claimed.add(index);
            bonuses.push(index);
          }
        });
      } else {
        plunked = true;
        samples.push({ t, x: impact.x, y: 0, event: "plunk" });
        break;
      }
    } else if (i % 2 === 0) {
      samples.push({ t, x: stone.x, y: stone.y });
    }
    if (stone.x > 9000 || stone.x < -800) {
      plunked = true;
      samples.push({ t, x: stone.x, y: stone.y, event: "plunk" });
      break;
    }
  }

  return {
    samples,
    skips: stone.skips,
    distance: Math.max(0, plunked ? samples[samples.length - 1]?.x ?? stone.x : stone.x),
    bonuses,
    plunked,
    impacts,
  };
}

export function scoreThrow(sim: ThrowSim): { points: number; meters: number } {
  const meters = Math.max(0, sim.distance) / PX_PER_METER;
  const skips = sim.skips;
  const skipPoints = (skips * (skips + 1) * 18) / 2;
  const distancePoints = Math.round(meters * 2.5);
  const targetPoints = sim.bonuses.length * 50;
  return { meters, points: Math.round(skipPoints + distancePoints + targetPoints) };
}

export function scoreRun(input: {
  skips: number;
  perfects: number;
  goods: number;
  meters: number;
  targetPoints: number;
}): { points: number; skipPoints: number; timingBonus: number; distancePoints: number } {
  const skipPoints = (input.skips * (input.skips + 1) * 18) / 2;
  const timingBonus = input.perfects * 35 + input.goods * 15;
  const distancePoints = Math.round(Math.max(0, input.meters) * 2.5);
  return {
    points: Math.round(skipPoints + timingBonus + distancePoints + input.targetPoints),
    skipPoints,
    timingBonus,
    distancePoints,
  };
}

export function rankFor(points: number): { name: string; blurb: string } {
  // Tuned for the longer skim: three untapped throws land on Stone Dancer or
  // Lake Legend. Myth stays above that passive ceiling and opens up once
  // PERFECT taps actually chain.
  if (points >= 8600) {
    return { name: "Myth of the Lake", blurb: "The water refused to let it sink." };
  }
  if (points >= 3400) {
    return { name: "Lake Legend", blurb: "Golden wakes all the way to the pines." };
  }
  if (points >= 1600) {
    return { name: "Stone Dancer", blurb: "You found the lake's rhythm." };
  }
  if (points >= 500) {
    return { name: "Skipper", blurb: "Clean plips. Tap on splash to chain further." };
  }
  return { name: "Shore Pebble", blurb: "Warm-up splash. Keep it low and fast." };
}

