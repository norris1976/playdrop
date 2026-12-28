import assert from "node:assert/strict";
import { register } from "node:module";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const srcRoot = join(here, "../src");

register(
  "data:text/javascript," +
    encodeURIComponent(`
      import { existsSync } from "node:fs";
      import { join } from "node:path";
      import { pathToFileURL } from "node:url";
      const srcRoot = ${JSON.stringify(srcRoot)};
      function resolveFile(base) {
        for (const ext of ["", ".ts", ".tsx", ".js", "/index.ts"]) {
          const candidate = base + ext;
          if (existsSync(candidate)) return candidate;
        }
        return base + ".ts";
      }
      export async function resolve(specifier, context, nextResolve) {
        if (specifier.startsWith("@/")) {
          const file = resolveFile(join(srcRoot, specifier.slice(2)));
          return { url: pathToFileURL(file).href, shortCircuit: true };
        }
        if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL) {
          const resolved = new URL(specifier, new URL(".", context.parentURL));
          const file = resolveFile(resolved.pathname);
          return { url: pathToFileURL(file).href, shortCircuit: true };
        }
        return nextResolve(specifier, context);
      }
    `),
  pathToFileURL("./"),
);

function installMemoryStorage() {
  const store = new Map<string, string>();
  const localStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  };
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      localStorage,
      matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    },
  });
}

const canvas = {
  getBoundingClientRect: () => ({ left: 0, width: 360, top: 0, height: 640 }),
} as HTMLCanvasElement;

async function loadEngine() {
  installMemoryStorage();
  return import("../src/games/sugarline/engine");
}

function simulateHold(
  engine: Awaited<ReturnType<typeof loadEngine>>,
  hz: number,
  holdSeconds: number,
  side: "left" | "right",
) {
  const model = engine.createSugar("daily");
  const dt = 1 / hz;
  const x = side === "left" ? 40 : 320;
  engine.pointerDown(model, canvas, x, 1);
  const frames = Math.round(holdSeconds * hz);
  for (let i = 0; i < frames; i++) engine.tick(model, dt);
  engine.pointerUp(model, 1);
  return model;
}

test("a short tap nudges about a lane-width fraction and then settles", async () => {
  const engine = await loadEngine();
  const model = simulateHold(engine, 60, 0.09, "right");
  const afterTap = model.x;
  assert.ok(afterTap > 0.08, `tap should move right, got ${afterTap}`);
  assert.ok(afterTap < 0.42, `tap should stay near one lane fraction, got ${afterTap}`);
  for (let i = 0; i < 36; i++) engine.tick(model, 1 / 60);
  assert.ok(Math.abs(model.vx) < 0.12, `release should kill carry, vx=${model.vx}`);
});

test("steering displacement stays close at 60 Hz and 120 Hz", async () => {
  const engine = await loadEngine();
  const a = simulateHold(engine, 60, 0.25, "left");
  const b = simulateHold(engine, 120, 0.25, "left");
  assert.ok(Math.abs(a.x - b.x) < 0.08, `60Hz x=${a.x} 120Hz x=${b.x}`);
});

test("a second pointer does not steal steering", async () => {
  const engine = await loadEngine();
  const model = engine.createSugar("daily");
  engine.pointerDown(model, canvas, 40, 1);
  engine.pointerDown(model, canvas, 320, 2);
  assert.equal(model.holdLeft, true);
  assert.equal(model.holdRight, false);
  engine.pointerUp(model, 2);
  assert.equal(model.dragging, true);
  engine.pointerUp(model, 1);
  assert.equal(model.dragging, false);
});

test("scripted short taps clear at least 4 of 5 gates on today's seed", async () => {
  const engine = await loadEngine();
  const model = engine.createSugar("daily");
  const dt = 1 / 60;
  engine.pointerDown(model, canvas, 180, 1);
  engine.pointerUp(model, 1);

  const tap = (side: "left" | "right") => {
    engine.pointerDown(model, canvas, side === "left" ? 40 : 320, 1);
    engine.tick(model, dt);
    engine.tick(model, dt);
    engine.pointerUp(model, 1);
  };

  let guard = 0;
  while (model.phase !== "results" && guard < 60 * 90) {
    guard += 1;
    const hazard = model.pickups
      .filter((item) => !item.taken && (item.kind === "traffic" || item.kind === "cone" || item.kind === "log"))
      .filter((item) => item.s > model.s - 0.4 && item.s < model.s + 16)
      .sort((a, b) => a.s - b.s)[0];
    if (hazard && Math.abs(model.x - hazard.worldX) < 0.62) {
      tap(hazard.worldX >= 0 ? "left" : "right");
    } else if (Math.abs(model.x) > 0.22) {
      tap(model.x > 0 ? "left" : "right");
    }
    engine.tick(model, dt);
  }

  const gates = model.course.pickups.filter((item) => item.kind === "gate").length;
  assert.equal(gates, 5);
  assert.ok(model.gates >= 4, `collected ${model.gates} of ${gates} gates, bumps=${model.bumps}, s=${model.s}`);
});
