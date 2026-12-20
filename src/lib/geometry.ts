import { hashSeed, mulberry32 } from "@/lib/daily";

export type Pt = { x: number; y: number };

export type CutLabel = "RAZOR" | "CLEAN" | "CLOSE" | "FAIR" | "ROUGH";

export type ShapeSource = {
  name: string;
  points: Pt[];
};

export type PreparedShape = {
  name: string;
  points: Pt[];
  fill: string;
};

export type SplitSuccess = {
  ok: true;
  west: Pt[];
  east: Pt[];
  westPct: number;
  eastPct: number;
  accuracy: number;
  points: number;
  label: CutLabel;
  delta: number;
};

export type SplitResult = SplitSuccess | { ok: false; reason: string };

const FILLS = ["#D95D39", "#2B594B", "#2E5A88"];

export function shoelace(poly: Pt[]): number {
  let sum = 0;
  for (let i = 0; i < poly.length; i++) {
    const j = (i + 1) % poly.length;
    sum += poly[i].x * poly[j].y - poly[j].x * poly[i].y;
  }
  return Math.abs(sum) / 2;
}

export function centroid(poly: Pt[]): Pt {
  let a = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < poly.length; i++) {
    const j = (i + 1) % poly.length;
    const cross = poly[i].x * poly[j].y - poly[j].x * poly[i].y;
    a += cross;
    cx += (poly[i].x + poly[j].x) * cross;
    cy += (poly[i].y + poly[j].y) * cross;
  }
  a *= 0.5;
  if (Math.abs(a) < 1e-8) {
    const avg = poly.reduce(
      (acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }),
      { x: 0, y: 0 },
    );
    const n = Math.max(1, poly.length);
    return { x: avg.x / n, y: avg.y / n };
  }
  return { x: cx / (6 * a), y: cy / (6 * a) };
}

function lineIntersect(s: Pt, e: Pt, ax: number, ay: number, bx: number, by: number): Pt {
  const sx = e.x - s.x;
  const sy = e.y - s.y;
  const dx = bx - ax;
  const dy = by - ay;
  const denom = sx * dy - sy * dx;
  const t = Math.abs(denom) < 1e-12 ? 0 : ((ax - s.x) * dy - (ay - s.y) * dx) / denom;
  return { x: s.x + t * sx, y: s.y + t * sy };
}

/** Sutherland–Hodgman clip of `poly` against the half-plane of directed line A→B. */
export function clipHalfPlane(
  poly: Pt[],
  ax: number,
  ay: number,
  bx: number,
  by: number,
  keepLeft: boolean,
): Pt[] {
  if (poly.length === 0) return [];
  const side = (p: Pt) => {
    const cross = (bx - ax) * (p.y - ay) - (by - ay) * (p.x - ax);
    return keepLeft ? cross : -cross;
  };
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const s = poly[i];
    const e = poly[(i + 1) % poly.length];
    const ss = side(s);
    const es = side(e);
    const sIn = ss >= -1e-8;
    const eIn = es >= -1e-8;
    if (eIn) {
      if (!sIn) out.push(lineIntersect(s, e, ax, ay, bx, by));
      out.push(e);
    } else if (sIn) {
      out.push(lineIntersect(s, e, ax, ay, bx, by));
    }
  }
  return out;
}

export function labelForDelta(delta: number): CutLabel {
  if (delta <= 0.5) return "RAZOR";
  if (delta <= 2) return "CLEAN";
  if (delta <= 5) return "CLOSE";
  if (delta <= 10) return "FAIR";
  return "ROUGH";
}

export function splitPolygon(poly: Pt[], a: Pt, b: Pt): SplitResult {
  const westRaw = clipHalfPlane(poly, a.x, a.y, b.x, b.y, true);
  const eastRaw = clipHalfPlane(poly, a.x, a.y, b.x, b.y, false);
  const total = shoelace(poly);
  const areaA = shoelace(westRaw);
  const areaB = shoelace(eastRaw);
  if (
    total < 1e-4 ||
    westRaw.length < 3 ||
    eastRaw.length < 3 ||
    areaA / total < 0.004 ||
    areaB / total < 0.004 ||
    Math.abs(areaA + areaB - total) / total > 0.025
  ) {
    return { ok: false, reason: "Cut through the shape." };
  }

  const pieceA = { poly: westRaw, area: areaA, c: centroid(westRaw) };
  const pieceB = { poly: eastRaw, area: areaB, c: centroid(eastRaw) };
  const [west, east] =
    pieceA.c.x <= pieceB.c.x ? [pieceA, pieceB] : [pieceB, pieceA];
  const westPct = (west.area / total) * 100;
  const eastPct = (east.area / total) * 100;
  const delta = Math.abs(westPct - 50);
  const accuracy = Math.max(0, 100 - delta * 2);
  return {
    ok: true,
    west: west.poly,
    east: east.poly,
    westPct,
    eastPct,
    accuracy,
    points: Math.max(0, Math.min(100, Math.round(accuracy))),
    label: labelForDelta(delta),
    delta,
  };
}

function arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, steps: number): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    pts.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry });
  }
  return pts;
}

function crescent(): Pt[] {
  const outer = arc(0, 0, 1, 0.86, 0.7, Math.PI * 2 - 0.55, 18);
  const inner = arc(0.34, 0.02, 0.74, 0.6, Math.PI * 2 - 0.42, 0.62, 14);
  return [...outer, ...inner];
}

function keyShape(): Pt[] {
  return [
    { x: -0.05, y: -0.22 },
    { x: -0.28, y: -0.48 },
    { x: -0.62, y: -0.52 },
    { x: -0.96, y: -0.28 },
    { x: -1.04, y: 0.04 },
    { x: -0.9, y: 0.34 },
    { x: -0.56, y: 0.5 },
    { x: -0.22, y: 0.34 },
    { x: -0.05, y: 0.16 },
    { x: 0.24, y: 0.16 },
    { x: 0.24, y: 0.42 },
    { x: 0.42, y: 0.42 },
    { x: 0.42, y: 0.16 },
    { x: 0.64, y: 0.16 },
    { x: 0.64, y: 0.52 },
    { x: 0.86, y: 0.52 },
    { x: 0.86, y: -0.16 },
    { x: 0.16, y: -0.16 },
  ];
}

function organicStar(): Pt[] {
  const radii = [1, 0.46, 0.9, 0.38, 0.96, 0.5, 0.82, 0.36, 1.05, 0.42, 0.88, 0.4];
  return radii.map((radius, i) => {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / radii.length + (i % 2 === 0 ? 0.05 : -0.08);
    return { x: Math.cos(a) * radius, y: Math.sin(a) * radius * 0.92 };
  });
}

export const SHAPES: ShapeSource[] = [
  {
    name: "Whale",
    points: [
      { x: 1.18, y: 0.04 },
      { x: 0.86, y: 0.2 },
      { x: 0.48, y: 0.16 },
      { x: 0.12, y: 0.34 },
      { x: -0.28, y: 0.26 },
      { x: -0.58, y: 0.4 },
      { x: -0.92, y: 0.66 },
      { x: -0.64, y: 0.16 },
      { x: -1.02, y: -0.18 },
      { x: -0.46, y: 0.02 },
      { x: -0.08, y: -0.2 },
      { x: 0.36, y: -0.26 },
      { x: 0.58, y: -0.08 },
      { x: 0.92, y: -0.02 },
    ],
  },
  { name: "Crescent", points: crescent() },
  { name: "Key", points: keyShape() },
  {
    name: "Boot",
    points: [
      { x: -0.18, y: 0.98 },
      { x: -0.5, y: 0.22 },
      { x: -0.42, y: -0.16 },
      { x: 0.98, y: -0.3 },
      { x: 1.2, y: 0.04 },
      { x: 0.7, y: 0.18 },
      { x: 0.4, y: 0.06 },
      { x: 0.2, y: 0.4 },
      { x: 0.02, y: 0.46 },
      { x: 0.06, y: 1 },
    ],
  },
  {
    name: "Mountain",
    points: [
      { x: -1.15, y: -0.28 },
      { x: -0.72, y: 0.42 },
      { x: -0.34, y: 0.02 },
      { x: 0.08, y: 0.78 },
      { x: 0.4, y: 0.12 },
      { x: 0.66, y: 0.5 },
      { x: 1.08, y: -0.08 },
      { x: 1.18, y: -0.36 },
      { x: -1.18, y: -0.36 },
    ],
  },
  {
    name: "Bracket",
    points: [
      { x: -0.78, y: 0.92 },
      { x: -0.78, y: -0.62 },
      { x: -0.22, y: -0.62 },
      { x: -0.22, y: 0.18 },
      { x: 0.35, y: 0.18 },
      { x: 0.48, y: 0.42 },
      { x: 0.92, y: 0.42 },
      { x: 0.92, y: 0.92 },
    ],
  },
  { name: "Starling", points: organicStar() },
  {
    name: "Mushroom",
    points: [
      { x: -0.98, y: 0.06 },
      { x: -0.62, y: 0.58 },
      { x: 0.05, y: 0.78 },
      { x: 0.72, y: 0.5 },
      { x: 0.98, y: 0.02 },
      { x: 0.36, y: 0.14 },
      { x: 0.3, y: 0.08 },
      { x: 0.34, y: -0.74 },
      { x: -0.22, y: -0.7 },
      { x: -0.18, y: 0.1 },
      { x: -0.48, y: 0.08 },
    ],
  },
  {
    name: "Girder",
    points: [
      { x: -0.9, y: 0.78 },
      { x: -0.9, y: 0.28 },
      { x: -0.24, y: 0.28 },
      { x: -0.24, y: -0.72 },
      { x: 0.2, y: -0.56 },
      { x: 0.26, y: 0.2 },
      { x: 0.96, y: 0.16 },
      { x: 0.96, y: 0.74 },
    ],
  },
  {
    name: "Pennant",
    points: [
      { x: -1.05, y: -0.12 },
      { x: -0.18, y: -0.18 },
      { x: -0.22, y: -0.62 },
      { x: 1.08, y: 0.08 },
      { x: -0.28, y: 0.66 },
      { x: -0.34, y: 0.2 },
      { x: -1.08, y: 0.28 },
    ],
  },
];

export function edgesSelfIntersect(poly: Pt[]): boolean {
  const n = poly.length;
  const orient = (p: Pt, q: Pt, r: Pt) =>
    Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    for (let j = i + 1; j < n; j++) {
      if (Math.abs(i - j) <= 1) continue;
      if (i === 0 && j === n - 1) continue;
      const c = poly[j];
      const d = poly[(j + 1) % n];
      const o1 = orient(a, b, c);
      const o2 = orient(a, b, d);
      const o3 = orient(c, d, a);
      const o4 = orient(c, d, b);
      if (o1 !== o2 && o3 !== o4 && o1 !== 0 && o2 !== 0 && o3 !== 0 && o4 !== 0) {
        return true;
      }
    }
  }
  return false;
}

export function transformShape(base: Pt[], rotation: number, flip: boolean): Pt[] {
  const c = Math.cos(rotation);
  const s = Math.sin(rotation);
  return base.map((p) => {
    const x = flip ? -p.x : p.x;
    const y = p.y;
    return { x: x * c - y * s, y: x * s + y * c };
  });
}

export function fitPoints(pts: Pt[], cx: number, cy: number, radius: number): Pt[] {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y);
    maxY = Math.max(maxY, p.y);
  }
  const w = Math.max(1e-6, maxX - minX);
  const h = Math.max(1e-6, maxY - minY);
  const scale = (radius * 2) / Math.max(w, h);
  const ox = (minX + maxX) / 2;
  const oy = (minY + maxY) / 2;
  return pts.map((p) => ({
    x: cx + (p.x - ox) * scale,
    y: cy + (p.y - oy) * scale,
  }));
}

function pickUnique(count: number, limit: number, rand: () => number): number[] {
  const bag = Array.from({ length: count }, (_, i) => i);
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag.slice(0, Math.min(limit, bag.length));
}

export function makeShape(index: number, rand: () => number, fillIndex: number): PreparedShape {
  const source = SHAPES[index % SHAPES.length];
  return {
    name: source.name,
    points: transformShape(source.points, rand() * Math.PI * 2, rand() > 0.5),
    fill: FILLS[fillIndex % FILLS.length],
  };
}

export function dailyShapes(dateKey: string, count = 5): PreparedShape[] {
  const rand = mulberry32(hashSeed(`onecut:${dateKey}`));
  return pickUnique(SHAPES.length, count, rand).map((index, order) =>
    makeShape(index, rand, order),
  );
}

export function practiceShape(seed: number): PreparedShape {
  const rand = mulberry32(seed >>> 0);
  const index = Math.floor(rand() * SHAPES.length);
  return makeShape(index, rand, Math.floor(rand() * FILLS.length));
}

export function squareEmoji(delta: number): string {
  if (delta <= 2) return "🟩";
  if (delta <= 5) return "🟨";
  if (delta <= 10) return "🟧";
  return "🟥";
}
