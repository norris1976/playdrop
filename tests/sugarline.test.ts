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

async function loadSugar() {
  return import("../src/lib/sugarline");
}

test("daily sugarline courses are deterministic for a UTC date", async () => {
  const { dailyCourse, fingerprint, sugarlineSeed } = await loadSugar();
  const a = dailyCourse("2026-12-28");
  const b = dailyCourse("2026-12-28");
  assert.equal(a.seed, sugarlineSeed("2026-12-28"));
  assert.equal(fingerprint(a), fingerprint(b));
  assert.equal(a.pickups.length, b.pickups.length);
  assert.deepEqual(
    a.pickups.map((item) => [item.kind, item.s, item.x]),
    b.pickups.map((item) => [item.kind, item.s, item.x]),
  );
});

test("different UTC dates build different sugarline highways", async () => {
  const { dailyCourse, fingerprint } = await loadSugar();
  const a = dailyCourse("2026-12-28");
  const b = dailyCourse("2026-12-29");
  assert.notEqual(a.seed, b.seed);
  assert.notEqual(fingerprint(a), fingerprint(b));
});

test("practice courses follow their own seed and stay off the daily fingerprint", async () => {
  const { dailyCourse, fingerprint, practiceCourse } = await loadSugar();
  const daily = dailyCourse("2026-12-28");
  const practice = practiceCourse(42);
  assert.equal(fingerprint(practiceCourse(42)), fingerprint(practice));
  assert.notEqual(fingerprint(daily), fingerprint(practice));
});

test("thirty UTC days of sugarline stay completable and stocked", async () => {
  const { COURSE_LENGTH, courseHasOpenLane, dailyCourse, sampleAt } = await loadSugar();
  for (let day = 0; day < 30; day++) {
    const key = new Date(Date.UTC(2026, 11, 18 + day)).toISOString().slice(0, 10);
    const course = dailyCourse(key);
    assert.equal(course.length, COURSE_LENGTH);
    assert.ok(course.pickups.length > 20, key);
    assert.equal(courseHasOpenLane(course), true, key);
    const mid = sampleAt(course.samples, course.length / 2);
    assert.ok(Number.isFinite(mid.center));
    assert.ok(course.pickups.every((item) => item.s > 80 && item.s < COURSE_LENGTH - 20));
  }
});

test("first-run inner hazards sit off the gate line and stay deterministic", async () => {
  const { BASE_SPEED, FIRST_FAIR_SECONDS, dailyCourse, fingerprint } = await loadSugar();
  const course = dailyCourse("2026-12-28");
  const again = dailyCourse("2026-12-28");
  assert.equal(fingerprint(course), fingerprint(again));
  const limit = 8 + BASE_SPEED * FIRST_FAIR_SECONDS;
  const early = course.pickups.filter(
    (item) => item.s <= limit && (item.kind === "traffic" || item.kind === "cone" || item.kind === "log"),
  );
  assert.ok(early.length > 0);
  for (const hazard of early) {
    if (hazard.lane === 1 || hazard.lane === 2 || Math.abs(hazard.x) < 0.52) {
      assert.ok(Math.abs(hazard.x) >= 0.6, `${hazard.kind} at ${hazard.x} still hugs the gate line`);
    }
    assert.ok(Math.abs(hazard.x) < 1.2, `${hazard.kind} was pushed off the visible road`);
  }
});

test("sugarline scoring rewards drift gates, near-misses, and ranks", async () => {
  const { buildCourse, dailyCourse, fingerprint, rankFor, scoreNearMiss, scorePickup, sugarlineSeed } =
    await loadSugar();
  assert.equal(scorePickup("sprinkle", 1, false), 22);
  assert.equal(scorePickup("gate", 2, true), 180);
  assert.ok(scorePickup("gate", 2, true) > scorePickup("gate", 2, false));
  assert.equal(scoreNearMiss(3), 144);
  assert.equal(rankFor(0).name, "Curb Candy");
  assert.equal(rankFor(7000).name, "Myth of the Mile");
  const rebuilt = buildCourse(sugarlineSeed("2026-12-25"), "2026-12-25");
  assert.equal(fingerprint(rebuilt), fingerprint(dailyCourse("2026-12-25")));
});
