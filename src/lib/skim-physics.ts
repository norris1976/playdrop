/**
 * Side-view stone skip.
 * World y grows downward. Water is y = 0. Air is negative. Shore is x < SHORE.
 */

export const SHORE_X = 40;
export const LAUNCH_Y = -36;

export const SKIM = {
  gravity: 1320,
  maxPull: 148,
  speed: 7.6,
  minPull: 16,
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
  /** Water-entry angle in radians, one per impact. Useful for the trajectory tint. */
  impacts: number[];
};

export function pullToVelocity(
  dx: number,
  dy: number,
): { vx: number; vy: number } | null {
  const dist = Math.hypot(dx, dy);
  if (dist < SKIM.minPull) return null;
  const cap = Math.min(dist, SKIM.maxPull);
  const ux = dx / dist;
  const uy = dy / dist;
  return { vx: -ux * cap * SKIM.speed, vy: -uy * cap * SKIM.speed };
}

export function anglePowerToVelocity(
  angleRad: number,
  power: number,
): { vx: number; vy: number } {
  const speed = Math.max(0.15, Math.min(1, power)) * SKIM.maxPull * SKIM.speed;
  return {
    vx: Math.cos(angleRad) * speed,
    vy: -Math.sin(angleRad) * speed,
  };
}

export function simulateThrow(
  vx0: number,
  vy0: number,
  targets: TargetSpec[] = [],
): ThrowSim {
  let x = 0;
  let y = LAUNCH_Y;
  let vx = vx0;
  let vy = vy0;
  let skips = 0;
  let t = 0;
  const dt = 1 / 120;
  const samples: Sample[] = [{ t: 0, x, y }];
  const bonuses: number[] = [];
  const claimed = new Set<number>();
  const impacts: number[] = [];
  let plunked = false;
  let skipLock = 0;

  const push = (event?: "skip" | "plunk") => {
    const last = samples[samples.length - 1];
    if (last && !event && t - last.t < 0.02) return;
    samples.push({ t, x, y, event });
  };

  for (let step = 0; step < 120 * 8; step++) {
    vy += SKIM.gravity * dt;
    x += vx * dt;
    y += vy * dt;
    t += dt;
    if (skipLock > 0) skipLock -= dt;

    if (y >= 0 && vy > 0 && skipLock <= 0) {
      y = 0;
      if (x < SHORE_X) {
        plunked = true;
        push("plunk");
        break;
      }
      const speed = Math.hypot(vx, vy);
      const incidence = Math.atan2(vy, Math.max(70, vx));
      impacts.push(incidence);
      const maxAngle = 0.74 - skips * 0.035;
      const minSpeed = 190 + skips * 36;
      if (
        vx > 90 &&
        incidence < maxAngle &&
        speed > minSpeed &&
        skips < 8
      ) {
        skips += 1;
        vy = -Math.abs(vy) * 0.8;
        vx *= 0.78;
        y = -1.1;
        skipLock = 0.04;
        push("skip");
        targets.forEach((target, index) => {
          if (claimed.has(index)) return;
          if (Math.abs(target.x - x) <= target.r + 26) {
            claimed.add(index);
            bonuses.push(index);
          }
        });
      } else {
        plunked = true;
        push("plunk");
        break;
      }
    } else if (step % 2 === 0) {
      push();
    }

    if (y > 400 || x > 4000 || x < -600) {
      plunked = true;
      push("plunk");
      break;
    }
  }

  const distance = Math.max(0, x);
  return { samples, skips, distance, bonuses, plunked, impacts };
}

export function scoreThrow(sim: ThrowSim): { points: number; meters: number } {
  const meters = sim.distance / 78;
  const skipScore = sim.skips * sim.skips * 14;
  const distScore = meters * 3.2;
  const bonusScore = sim.bonuses.length * 45;
  return {
    meters,
    points: Math.round(skipScore + distScore + bonusScore),
  };
}

export function rankFor(points: number): { name: string; blurb: string } {
  if (points >= 1050) {
    return { name: "Myth of the Lake", blurb: "The water kept saying yes." };
  }
  if (points >= 620) {
    return { name: "Lake Legend", blurb: "Three stones and a long memory." };
  }
  if (points >= 340) {
    return { name: "Stone Dancer", blurb: "The lake gave you a rhythm." };
  }
  if (points >= 140) {
    return { name: "Skipper", blurb: "A clean plip, then another." };
  }
  return { name: "Shore Pebble", blurb: "The first throw is a question." };
}

export function sampleAt(samples: Sample[], time: number): Sample {
  if (samples.length === 0) return { t: 0, x: 0, y: LAUNCH_Y };
  if (time <= samples[0].t) return samples[0];
  const last = samples[samples.length - 1];
  if (time >= last.t) return last;
  let lo = 0;
  let hi = samples.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].t <= time) lo = mid;
    else hi = mid;
  }
  const a = samples[lo];
  const b = samples[hi];
  const span = b.t - a.t || 1;
  const u = (time - a.t) / span;
  return {
    t: time,
    x: a.x + (b.x - a.x) * u,
    y: a.y + (b.y - a.y) * u,
  };
}
