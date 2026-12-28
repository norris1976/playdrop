/** Daily candy-highway course for SUGARLINE. Same UTC seed, same road. */

import { hashSeed, mulberry32 } from "@/lib/daily";

export const COURSE_LENGTH = 1320;
export const ROAD_HALF = 1.38;
export const CAR_HALF_W = 0.3;
export const CAR_HALF_L = 0.5;
export const BASE_SPEED = 18.4;
export const BOOST_SPEED = 28.5;
export const OFFROAD_SPEED = 11.2;
export const BUMP_SPEED = 9.4;
export const SAMPLE_STEP = 4;
export const START_CLEAR = 96;
export const FINISH_CLEAR = 48;
export const FIRST_FAIR_SECONDS = 15;
export const LANE_SLOTS = [-0.82, -0.28, 0.28, 0.82] as const;
export const GATE_LINE = 0;

/** Steering constants. `before` is the Week 04 ship feel; `after` is the phone tune. */
export const STEER_BEFORE = {
  grip: 7.2,
  driftGrip: 4.8,
  vxDamp: 0.04,
  driftDamp: 0.18,
  driftFollow: 8,
  driftCarry: 1.8,
  xScale: 1.15,
  dragGain: 2.2,
} as const;

export const STEER_AFTER = {
  accel: 12.4,
  maxVx: 2.05,
  tapImpulse: 1.18,
  releaseDamp: 18,
  centerPull: 5.2,
  centerMaxVx: 1.15,
  settleVx: 0.04,
} as const;

export type PickupKind = "sprinkle" | "gate" | "boost" | "traffic" | "cone" | "log";

export type CoursePickup = {
  id: number;
  kind: PickupKind;
  s: number;
  x: number;
  lane: number;
  color: string;
  speed: number;
};

export type CourseSample = {
  s: number;
  center: number;
  heading: number;
};

export type SugarCourse = {
  seed: number;
  dateKey: string;
  length: number;
  samples: CourseSample[];
  pickups: CoursePickup[];
};

export type RankBand = { min: number; name: string; blurb: string };

export const RANKS: RankBand[] = [
  { min: 0, name: "Curb Candy", blurb: "The highway noticed you. Next run, hold the drift." },
  { min: 900, name: "Sprinkle Rookie", blurb: "Coins stuck to the bumper. The gates are waiting." },
  { min: 1800, name: "Drift Cadet", blurb: "You found the slide. Keep the combo alive." },
  { min: 2800, name: "Gate Hopper", blurb: "Peppermint gates lit up. Near-misses paid rent." },
  { min: 4000, name: "Sugar Ace", blurb: "The candy line bent around you. Clean and loud." },
  { min: 5400, name: "Line Legend", blurb: "A daily run worth pinning to the fridge." },
  { min: 7000, name: "Myth of the Mile", blurb: "The highway still smells like frosting." },
];

const TRAFFIC_COLORS = ["#3DDC97", "#7B5CFF", "#FF8A3D", "#4CC9F0", "#FF4D8D"];
const SPRINKLE_COLORS = ["#FF4D8D", "#FFD23F", "#3DDC97", "#4CC9F0", "#7B5CFF", "#FF8A3D"];

export function sugarlineSeed(dateKey: string): number {
  return hashSeed(`sugarline:${dateKey}`);
}

export function practiceSeed(now = Date.now(), salt = Math.random()): number {
  return (Math.floor(now) ^ Math.floor(salt * 1_000_000_000)) >>> 0;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Smooth seeded centreline. Heading stays gentle so the road reads on a phone. */
export function buildCentreline(seed: number, length = COURSE_LENGTH): CourseSample[] {
  const rand = mulberry32(seed);
  const waves = [
    { amp: 0.55 + rand() * 0.35, freq: 0.011 + rand() * 0.006, phase: rand() * Math.PI * 2 },
    { amp: 0.28 + rand() * 0.22, freq: 0.023 + rand() * 0.01, phase: rand() * Math.PI * 2 },
    { amp: 0.12 + rand() * 0.12, freq: 0.041 + rand() * 0.016, phase: rand() * Math.PI * 2 },
  ];
  const samples: CourseSample[] = [];
  const count = Math.ceil(length / SAMPLE_STEP) + 2;
  for (let i = 0; i < count; i++) {
    const s = i * SAMPLE_STEP;
    const ease = s < START_CLEAR ? s / START_CLEAR : 1;
    let center = 0;
    let slope = 0;
    for (const wave of waves) {
      center += wave.amp * Math.sin(s * wave.freq + wave.phase) * ease;
      slope += wave.amp * wave.freq * Math.cos(s * wave.freq + wave.phase) * ease;
    }
    samples.push({ s, center, heading: Math.atan(slope) });
  }
  return samples;
}

export function sampleAt(samples: CourseSample[], s: number): CourseSample {
  if (samples.length === 0) return { s, center: 0, heading: 0 };
  const clamped = clamp(s, 0, samples[samples.length - 1]!.s);
  const index = clamp(Math.floor(clamped / SAMPLE_STEP), 0, samples.length - 2);
  const a = samples[index]!;
  const b = samples[index + 1]!;
  const span = b.s - a.s || 1;
  const t = (clamped - a.s) / span;
  return {
    s: clamped,
    center: lerp(a.center, b.center, t),
    heading: lerp(a.heading, b.heading, t),
  };
}

function laneX(rand: () => number, lane: number): number {
  const base = LANE_SLOTS[clamp(lane, 0, LANE_SLOTS.length - 1)]!;
  return base + (rand() - 0.5) * 0.08;
}

function hazardClearance(kind: PickupKind): number {
  if (kind === "traffic") return 0.42 + 0.3 + 0.1;
  if (kind === "log") return 0.38 + 0.3 + 0.1;
  if (kind === "cone") return 0.26 + 0.3 + 0.1;
  return 0;
}

/** First ~15s: push inner-lane hazards off the gate line so a gate chase stays fair. */
export function easeEarlyHazards(pickups: CoursePickup[], startS = 8): void {
  const limit = startS + BASE_SPEED * FIRST_FAIR_SECONDS;
  for (const item of pickups) {
    if (item.s > limit) continue;
    if (item.kind !== "traffic" && item.kind !== "cone" && item.kind !== "log") continue;
    const inner = item.lane === 1 || item.lane === 2 || Math.abs(item.x) < 0.52;
    if (!inner) continue;
    const clear = hazardClearance(item.kind);
    const sign = item.x === 0 ? (item.lane <= 1 ? -1 : 1) : Math.sign(item.x);
    if (Math.abs(item.x) < clear) item.x = sign * clear;
    item.x = clamp(item.x, -ROAD_HALF + 0.22, ROAD_HALF - 0.22);
  }
}

export function nearestAssistX(x: number): number {
  const targets = [GATE_LINE, ...LANE_SLOTS];
  let best = targets[0]!;
  let bestDist = Math.abs(x - best);
  for (const target of targets) {
    const dist = Math.abs(x - target);
    if (dist < bestDist) {
      best = target;
      bestDist = dist;
    }
  }
  return best;
}

function pickKind(rand: () => number, s: number, length: number): PickupKind {
  const t = s / length;
  const roll = rand();
  if (t < 0.12) {
    if (roll < 0.55) return "sprinkle";
    if (roll < 0.82) return "gate";
    return "boost";
  }
  if (roll < 0.28) return "sprinkle";
  if (roll < 0.46) return "gate";
  if (roll < 0.58) return "boost";
  if (roll < 0.78) return "traffic";
  if (roll < 0.9) return "cone";
  return "log";
}

export function buildCourse(seed: number, dateKey = ""): SugarCourse {
  const rand = mulberry32(seed ^ 0x9e3779b9);
  const samples = buildCentreline(seed);
  const pickups: CoursePickup[] = [];
  let s = START_CLEAR;
  let id = 0;
  let lastLane = 1;
  while (s < COURSE_LENGTH - FINISH_CLEAR) {
    const gap = 22 + rand() * 18;
    s += gap;
    if (s >= COURSE_LENGTH - FINISH_CLEAR) break;
    const kind = pickKind(rand, s, COURSE_LENGTH);
    let lane = Math.floor(rand() * 4);
    if (kind === "traffic" || kind === "cone" || kind === "log") {
      if (lane === lastLane && rand() < 0.7) lane = (lane + 1 + Math.floor(rand() * 2)) % 4;
    }
    lastLane = lane;
    const cluster = kind === "sprinkle" ? 3 + Math.floor(rand() * 3) : 1;
    for (let i = 0; i < cluster; i++) {
      const at = s + i * 5.2;
      if (at >= COURSE_LENGTH - FINISH_CLEAR) break;
      pickups.push({
        id: id++,
        kind,
        s: at,
        x: kind === "gate" ? 0 : laneX(rand, lane),
        lane,
        color:
          kind === "sprinkle"
            ? SPRINKLE_COLORS[Math.floor(rand() * SPRINKLE_COLORS.length)]!
            : kind === "traffic"
              ? TRAFFIC_COLORS[Math.floor(rand() * TRAFFIC_COLORS.length)]!
              : kind === "boost"
                ? "#FFD23F"
                : kind === "gate"
                  ? "#FF4D8D"
                  : "#1B1530",
        speed: kind === "traffic" ? 6.4 + rand() * 3.2 : 0,
      });
    }
    if (kind === "sprinkle") s += cluster * 5.2;
  }
  easeEarlyHazards(pickups);
  return { seed, dateKey, length: COURSE_LENGTH, samples, pickups };
}

export function dailyCourse(dateKey: string): SugarCourse {
  return buildCourse(sugarlineSeed(dateKey), dateKey);
}

export function practiceCourse(seed: number): SugarCourse {
  return buildCourse(seed >>> 0, "practice");
}

export function rankFor(score: number): RankBand {
  let current = RANKS[0]!;
  for (const rank of RANKS) {
    if (score >= rank.min) current = rank;
  }
  return current;
}

export function comboMultiplier(combo: number): number {
  return clamp(Math.floor(combo), 1, 8);
}

export function scorePickup(kind: PickupKind, combo: number, drifting: boolean): number {
  const mult = comboMultiplier(combo);
  if (kind === "sprinkle") return 22 * mult;
  if (kind === "gate") return (drifting ? 90 : 34) * mult;
  if (kind === "boost") return 18 * mult;
  return 0;
}

export function scoreNearMiss(combo: number): number {
  return 48 * comboMultiplier(combo);
}

export function scoreDistance(units: number): number {
  return Math.max(0, Math.round(units));
}

export function finishBonus(combo: number): number {
  return 180 + comboMultiplier(combo) * 20;
}

export function fingerprint(course: SugarCourse): string {
  const heads = course.pickups
    .slice(0, 12)
    .map((item) => `${item.kind[0]}${item.s.toFixed(1)}:${item.x.toFixed(2)}`)
    .join("|");
  const mid = sampleAt(course.samples, course.length * 0.5);
  return `${course.seed}:${course.pickups.length}:${mid.center.toFixed(3)}:${heads}`;
}

/** True when a lane stays open past every solid hazard. */
export function courseHasOpenLane(course: SugarCourse): boolean {
  const solids = course.pickups.filter((item) => item.kind === "cone" || item.kind === "log" || item.kind === "traffic");
  for (const hazard of solids) {
    const nearby = solids.filter((other) => Math.abs(other.s - hazard.s) < 10);
    const blocked = new Set(nearby.map((item) => item.lane));
    if (blocked.size >= 4) return false;
  }
  return course.pickups.some((item) => item.kind === "gate") && course.pickups.some((item) => item.kind === "sprinkle");
}

export function shareGlyphs(opts: { gates: number; nearMisses: number; sprinkles: number; bumps: number }): string {
  const drift = "🌀".repeat(Math.min(4, Math.max(0, Math.ceil(opts.gates / 3))));
  const close = "✨".repeat(Math.min(4, Math.max(0, Math.ceil(opts.nearMisses / 2))));
  const candy = "🍬".repeat(Math.min(4, Math.max(0, Math.ceil(opts.sprinkles / 8))));
  const bump = opts.bumps > 0 ? "💥" : "";
  return `${drift}${close}${candy}${bump}` || "🏁";
}
