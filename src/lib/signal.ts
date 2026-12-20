import { hashSeed, mulberry32 } from "@/lib/daily";

export type RotKind = "cardinal" | "diagonal" | "mirror";

export type Rotator = {
  kind: RotKind;
  x: number;
  y: number;
  /** Solution rotation. Runtime boards copy this and then scramble. */
  rot: number;
};

export type Marker = { kind: "boat" | "reef"; x: number; y: number };

export type PuzzleDef = {
  name: string;
  blurb: string;
  w: number;
  h: number;
  rotators: Rotator[];
  markers: Marker[];
};

export type BeamSeg = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  reef: boolean;
};

export type EvalResult = {
  solved: boolean;
  boatsLit: number;
  boatsTotal: number;
  reefsHit: number;
  lit: boolean[];
  beams: BeamSeg[];
  visited: string[];
};

export type RuntimeBoard = {
  def: PuzzleDef;
  rots: number[];
  initial: number[];
  par: number;
};

export const VECTORS = [
  { x: 0, y: -1 },
  { x: 1, y: -1 },
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
  { x: -1, y: 1 },
  { x: -1, y: 0 },
  { x: -1, y: -1 },
];

export function modOf(kind: RotKind): number {
  if (kind === "mirror") return 2;
  if (kind === "cardinal") return 4;
  return 8;
}

export function lightDir(kind: RotKind, rot: number): number {
  if (kind === "cardinal") return (rot % 4) * 2;
  return rot % 8;
}

export function reflectDir(dir: number, mirrorRot: number): number {
  const v = VECTORS[((dir % 8) + 8) % 8];
  const n = mirrorRot % 2 === 0 ? { x: 1, y: 1 } : { x: 1, y: -1 };
  const nn = n.x * n.x + n.y * n.y;
  const dot = v.x * n.x + v.y * n.y;
  const rx = v.x - ((2 * dot) / nn) * n.x;
  const ry = v.y - ((2 * dot) / nn) * n.y;
  const sx = Math.abs(rx) < 1e-6 ? 0 : rx > 0 ? 1 : -1;
  const sy = Math.abs(ry) < 1e-6 ? 0 : ry > 0 ? 1 : -1;
  for (let i = 0; i < VECTORS.length; i++) {
    if (VECTORS[i].x === sx && VECTORS[i].y === sy) return i;
  }
  return dir;
}

type Occ =
  | { type: "reef"; index: number }
  | { type: "boat"; index: number }
  | { type: RotKind; index: number };

export function evaluate(def: PuzzleDef, rots: number[]): EvalResult {
  const occ = new Map<string, Occ>();
  def.rotators.forEach((rotator, index) => {
    occ.set(`${rotator.x},${rotator.y}`, { type: rotator.kind, index });
  });
  def.markers.forEach((marker, index) => {
    occ.set(`${marker.x},${marker.y}`, { type: marker.kind, index });
  });

  const lit = def.markers.map(() => false);
  const beams: BeamSeg[] = [];
  const visited = new Set<string>();
  let reefsHit = 0;

  def.rotators.forEach((rotator, index) => {
    if (rotator.kind === "mirror") return;
    let x = rotator.x;
    let y = rotator.y;
    let dir = lightDir(rotator.kind, rots[index] ?? rotator.rot);
    const seen = new Set<string>();
    for (let step = 0; step < 64; step++) {
      const v = VECTORS[dir];
      const nx = x + v.x;
      const ny = y + v.y;
      if (nx < 0 || ny < 0 || nx >= def.w || ny >= def.h) {
        beams.push({
          x1: x + 0.5,
          y1: y + 0.5,
          x2: x + 0.5 + v.x * 0.55,
          y2: y + 0.5 + v.y * 0.55,
          reef: false,
        });
        break;
      }
      const key = `${nx},${ny},${dir}`;
      if (seen.has(key)) break;
      seen.add(key);
      visited.add(`${nx},${ny}`);
      const hit = occ.get(`${nx},${ny}`);
      const reef = hit?.type === "reef";
      beams.push({
        x1: x + 0.5,
        y1: y + 0.5,
        x2: nx + 0.5,
        y2: ny + 0.5,
        reef,
      });
      if (reef) {
        reefsHit += 1;
        break;
      }
      if (hit && (hit.type === "cardinal" || hit.type === "diagonal")) break;
      if (hit?.type === "boat") lit[hit.index] = true;
      if (hit?.type === "mirror") {
        dir = reflectDir(dir, (rots[hit.index] ?? 0) % 2);
      }
      x = nx;
      y = ny;
    }
  });

  const boatIndexes = def.markers
    .map((marker, index) => (marker.kind === "boat" ? index : -1))
    .filter((index) => index >= 0);
  const boatsLit = boatIndexes.filter((index) => lit[index]).length;
  const boatsTotal = boatIndexes.length;
  return {
    solved: boatsTotal > 0 && boatsLit === boatsTotal && reefsHit === 0,
    boatsLit,
    boatsTotal,
    reefsHit,
    lit,
    beams,
    visited: [...visited],
  };
}

function encode(rots: number[], mods: number[]): number {
  let n = 0;
  for (let i = 0; i < rots.length; i++) n = n * mods[i] + rots[i];
  return n;
}

function decode(n: number, mods: number[]): number[] {
  const rots = new Array<number>(mods.length);
  for (let i = mods.length - 1; i >= 0; i--) {
    rots[i] = n % mods[i];
    n = Math.floor(n / mods[i]);
  }
  return rots;
}

/** Fewest clockwise taps from `start` to any solved state. Null if unsolvable. */
export function minimumMoves(def: PuzzleDef, start: number[]): number | null {
  const mods = def.rotators.map((rotator) => modOf(rotator.kind));
  const startKey = encode(start, mods);
  if (evaluate(def, start).solved) return 0;
  const seen = new Set<number>([startKey]);
  const queue: { n: number; d: number }[] = [{ n: startKey, d: 0 }];
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    if (cur.d > 18) continue;
    const rots = decode(cur.n, mods);
    for (let i = 0; i < rots.length; i++) {
      const next = rots.slice();
      next[i] = (next[i] + 1) % mods[i];
      const key = encode(next, mods);
      if (seen.has(key)) continue;
      seen.add(key);
      if (evaluate(def, next).solved) return cur.d + 1;
      queue.push({ n: key, d: cur.d + 1 });
    }
  }
  return null;
}

export function scramble(def: PuzzleDef, seed: number, clicks: number): number[] {
  const mods = def.rotators.map((rotator) => modOf(rotator.kind));
  const rots = def.rotators.map((rotator) => rotator.rot % modOf(rotator.kind));
  const rand = mulberry32(seed >>> 0);
  const turns = Math.max(1, clicks);
  for (let i = 0; i < turns; i++) {
    const index = Math.floor(rand() * rots.length);
    rots[index] = (rots[index] + 1 + Math.floor(rand() * (mods[index] - 1))) % mods[index];
  }
  let guard = 0;
  while (evaluate(def, rots).solved && guard < 16) {
    const index = guard % rots.length;
    rots[index] = (rots[index] + 1) % mods[index];
    guard += 1;
  }
  return rots;
}

export const CALM_COVE: PuzzleDef = {
  name: "Calm Cove",
  blurb: "Still water. A short reach.",
  w: 8,
  h: 6,
  rotators: [{ kind: "cardinal", x: 1, y: 3, rot: 1 }],
  markers: [
    { kind: "boat", x: 3, y: 3 },
    { kind: "boat", x: 6, y: 3 },
    { kind: "reef", x: 0, y: 3 },
    { kind: "reef", x: 1, y: 5 },
    { kind: "reef", x: 1, y: 1 },
    { kind: "reef", x: 4, y: 0 },
  ],
};

export const FOGGY_STRAIT: PuzzleDef = {
  name: "Foggy Strait",
  blurb: "The channel turns.",
  w: 8,
  h: 8,
  rotators: [
    { kind: "cardinal", x: 1, y: 1, rot: 1 },
    { kind: "mirror", x: 5, y: 1, rot: 1 },
  ],
  markers: [
    { kind: "boat", x: 3, y: 1 },
    { kind: "boat", x: 5, y: 3 },
    { kind: "boat", x: 5, y: 6 },
    { kind: "reef", x: 6, y: 1 },
    { kind: "reef", x: 1, y: 4 },
    { kind: "reef", x: 0, y: 1 },
    { kind: "reef", x: 3, y: 5 },
  ],
};

export const STORM_SOUND: PuzzleDef = {
  name: "Storm Sound",
  blurb: "More lamps, less room.",
  w: 8,
  h: 8,
  rotators: [
    { kind: "cardinal", x: 1, y: 2, rot: 1 },
    { kind: "mirror", x: 4, y: 2, rot: 0 },
    { kind: "diagonal", x: 6, y: 6, rot: 7 },
    { kind: "cardinal", x: 6, y: 3, rot: 3 },
  ],
  markers: [
    { kind: "boat", x: 2, y: 2 },
    { kind: "boat", x: 4, y: 1 },
    { kind: "boat", x: 5, y: 5 },
    { kind: "boat", x: 3, y: 3 },
    { kind: "boat", x: 4, y: 3 },
    { kind: "reef", x: 6, y: 2 },
    { kind: "reef", x: 1, y: 6 },
    { kind: "reef", x: 7, y: 4 },
    { kind: "reef", x: 3, y: 5 },
  ],
};

export const DAILY_BOARDS: PuzzleDef[] = [CALM_COVE, FOGGY_STRAIT, STORM_SOUND];

export function toRuntime(def: PuzzleDef, rots: number[], par: number): RuntimeBoard {
  return { def, rots: rots.slice(), initial: rots.slice(), par };
}

export function dailyBoards(dateKey: string): RuntimeBoard[] {
  const clicks = [3, 5, 7];
  return DAILY_BOARDS.map((def, index) => {
    const seed = hashSeed(`${dateKey}:signal:${index}`);
    const rots = scramble(def, seed, clicks[index] ?? 4);
    const par = minimumMoves(def, rots) ?? clicks[index] ?? 4;
    return toRuntime(def, rots, par);
  });
}

export function harbourEmoji(moves: number, par: number): string {
  if (moves <= par) return "⭐";
  if (moves <= par + 2) return "⚓";
  return "🏮";
}

export function nightRank(moves: number, par: number): { name: string; blurb: string } {
  if (moves <= par) {
    return { name: "Harbour Master", blurb: "On par with the tide tables." };
  }
  if (moves <= par + 3) {
    return { name: "Keeper", blurb: "Every boat home, with a little extra lamp-work." };
  }
  if (moves <= par + 7) {
    return { name: "Navigator", blurb: "The harbour is lit. The log is honest." };
  }
  return { name: "Deckhand", blurb: "The boats are safe. The lamp room is tired." };
}

function cellFree(occ: Set<string>, x: number, y: number): boolean {
  return !occ.has(`${x},${y}`);
}

export function generatePractice(seed: number): RuntimeBoard {
  const rand = mulberry32(seed >>> 0);
  for (let attempt = 0; attempt < 48; attempt++) {
    const w = 7;
    const h = 7;
    const occ = new Set<string>();
    const place = () => {
      for (let n = 0; n < 40; n++) {
        const x = Math.floor(rand() * w);
        const y = Math.floor(rand() * h);
        if (cellFree(occ, x, y)) {
          occ.add(`${x},${y}`);
          return { x, y };
        }
      }
      return null;
    };

    const rotators: Rotator[] = [];
    const lightCount = rand() > 0.35 ? 2 : 1;
    for (let i = 0; i < lightCount; i++) {
      const spot = place();
      if (!spot) continue;
      const kind: RotKind = i === 0 || rand() > 0.45 ? "cardinal" : "diagonal";
      rotators.push({
        kind,
        x: spot.x,
        y: spot.y,
        rot: Math.floor(rand() * modOf(kind)),
      });
    }
    if (rotators.length === 0) continue;
    if (rand() > 0.25) {
      const spot = place();
      if (spot) {
        rotators.push({
          kind: "mirror",
          x: spot.x,
          y: spot.y,
          rot: Math.floor(rand() * 2),
        });
      }
    }

    const draft: PuzzleDef = {
      name: "Practice Harbour",
      blurb: "A generated chart. Always solvable.",
      w,
      h,
      rotators,
      markers: [],
    };
    const solution = rotators.map((rotator) => rotator.rot);
    const probe = evaluate(draft, solution);
    const water = probe.visited.filter((key) => !occ.has(key));
    if (water.length < 3) continue;
    const boatCount = water.length >= 5 && rand() > 0.4 ? 3 : 2;
    const markers: Marker[] = [];
    const used = new Set<string>(occ);
    for (let i = 0; i < boatCount; i++) {
      const key = water.find((cell) => !used.has(cell));
      if (!key) break;
      used.add(key);
      const [x, y] = key.split(",").map(Number);
      markers.push({ kind: "boat", x, y });
    }
    if (markers.length < 2) continue;

    const open: string[] = [];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const key = `${x},${y}`;
        if (!used.has(key) && !probe.visited.includes(key)) open.push(key);
      }
    }
    for (let i = open.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [open[i], open[j]] = [open[j], open[i]];
    }
    const reefCount = Math.min(open.length, 3 + Math.floor(rand() * 2));
    for (let i = 0; i < reefCount; i++) {
      const [x, y] = open[i].split(",").map(Number);
      markers.push({ kind: "reef", x, y });
    }

    const def: PuzzleDef = { ...draft, markers };
    if (!evaluate(def, solution).solved) continue;
    const rots = scramble(def, Math.floor(rand() * 1_000_000_000), 4 + Math.floor(rand() * 4));
    const par = minimumMoves(def, rots);
    if (par === null || par < 1) continue;
    return toRuntime(def, rots, par);
  }

  const rots = scramble(CALM_COVE, seed, 3);
  const par = minimumMoves(CALM_COVE, rots) ?? 2;
  return toRuntime(
    { ...CALM_COVE, name: "Practice Harbour", blurb: "A generated chart. Always solvable." },
    rots,
    par,
  );
}
