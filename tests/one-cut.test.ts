import assert from "node:assert/strict";
import { register } from "node:module";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { splitPolygon } from "../src/lib/geometry";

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
        return nextResolve(specifier, context);
      }
    `),
  pathToFileURL("./"),
);

async function loadEngine() {
  return import("../src/games/one-cut/engine");
}

function cutLine(width: number, height: number) {
  return {
    start: { x: width * 0.18, y: height * 0.22 },
    end: { x: width * 0.82, y: height * 0.7 },
  };
}

test("pointer cancel clears the drag and does not record a cut", async () => {
  const { createOne, ensureFit, pointerCancel, pointerDown, pointerMove, pointerUp } = await loadEngine();
  const model = createOne("practice");
  ensureFit(model, 360, 640);
  const { start, end } = cutLine(360, 640);
  pointerDown(model, start.x, start.y);
  pointerMove(model, end.x, end.y);
  pointerCancel(model);
  pointerUp(model);
  assert.equal(model.cuts.length, 0);
  assert.equal(model.phase, "ready");
  assert.equal(model.split, null);
  assert.equal(model.drag, null);
  assert.equal(model.dragStart, null);
  assert.equal(model.pieces.length, 0);
});

test("preview split percentages match the committed split for the same cut line", async () => {
  const { createOne, ensureFit, pointerDown, pointerMove, pointerUp, previewCut } = await loadEngine();
  const model = createOne("practice");
  ensureFit(model, 390, 700);
  const { start, end } = cutLine(390, 700);
  pointerDown(model, start.x, start.y);
  pointerMove(model, end.x, end.y);
  const preview = previewCut(model);
  assert.ok(preview, "expected a live preview split");
  pointerUp(model);
  assert.ok(model.split);
  assert.equal(model.split?.westPct, preview.westPct);
  assert.equal(model.split?.eastPct, preview.eastPct);
  assert.equal(model.split?.delta, preview.delta);
  assert.equal(model.split?.points, preview.points);
  assert.equal(model.cuts.length, 1);
});

test("scoring math stays 100 minus twice the distance from 50%", async () => {
  const { createOne, ensureFit, pointerDown, pointerMove, pointerUp, snapshot } = await loadEngine();
  const square = [
    { x: 0, y: 0 },
    { x: 2, y: 0 },
    { x: 2, y: 2 },
    { x: 0, y: 2 },
  ];
  const midline = splitPolygon(square, { x: 1, y: -1 }, { x: 1, y: 3 });
  assert.equal(midline.ok, true);
  if (midline.ok) {
    assert.equal(midline.delta, 0);
    assert.equal(midline.accuracy, 100);
    assert.equal(midline.points, 100);
    assert.equal(midline.label, "RAZOR");
  }

  const model = createOne("practice");
  ensureFit(model, 360, 640);
  const { start, end } = cutLine(360, 640);
  pointerDown(model, start.x, start.y);
  pointerMove(model, end.x, end.y);
  pointerUp(model);
  assert.ok(model.split);
  const split = model.split!;
  assert.equal(split.delta, Math.abs(split.westPct - 50));
  assert.equal(split.accuracy, Math.max(0, 100 - split.delta * 2));
  assert.equal(split.points, Math.max(0, Math.min(100, Math.round(split.accuracy))));
  assert.equal(model.cuts[0]?.points, split.points);

  const hud = snapshot(model);
  assert.match(hud.resultLabel, /% off 50\/50 · \d+ pts$/);
  assert.equal(hud.share.includes(`${hud.shareTitle}\n${hud.shareIcons}`), true);
  assert.equal(hud.share.endsWith(hud.shareUrl), true);
  assert.equal(hud.share.includes("https://playdrop-seven.vercel.app/games/one-cut"), true);
});
