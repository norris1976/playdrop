import assert from "node:assert/strict";
import { test } from "node:test";
import { dailyIndex } from "../src/lib/daily";
import {
  SHAPES,
  clipHalfPlane,
  dailyShapes,
  edgesSelfIntersect,
  shoelace,
  splitPolygon,
} from "../src/lib/geometry";
import {
  anglePowerToVelocity,
  scoreThrow,
  simulateThrow,
} from "../src/lib/skim-physics";
import {
  CALM_COVE,
  DAILY_BOARDS,
  dailyBoards,
  evaluate,
  generatePractice,
  reflectDir,
} from "../src/lib/signal";

test("daily index is 1 on launch Friday", () => {
  assert.equal(dailyIndex("2026-12-18"), 1);
  assert.equal(dailyIndex("2026-12-20"), 3);
});

test("square splits 50/50 on the midline", () => {
  const square = [
    { x: 0, y: 0 },
    { x: 2, y: 0 },
    { x: 2, y: 2 },
    { x: 0, y: 2 },
  ];
  const left = clipHalfPlane(square, 1, -1, 1, 3, true);
  const right = clipHalfPlane(square, 1, -1, 1, 3, false);
  assert.ok(Math.abs(shoelace(left) - 2) < 1e-6);
  assert.ok(Math.abs(shoelace(right) - 2) < 1e-6);
  const split = splitPolygon(square, { x: 1, y: -1 }, { x: 1, y: 3 });
  assert.equal(split.ok, true);
  if (split.ok) {
    assert.ok(split.accuracy > 99.9);
    assert.equal(split.label, "RAZOR");
    assert.equal(split.points, 100);
  }
});

test("a missed cut is rejected", () => {
  const square = [
    { x: 0, y: 0 },
    { x: 2, y: 0 },
    { x: 2, y: 2 },
    { x: 0, y: 2 },
  ];
  const split = splitPolygon(square, { x: -1, y: -1 }, { x: -1, y: 3 });
  assert.equal(split.ok, false);
});

test("catalog silhouettes are simple and have area", () => {
  for (const shape of SHAPES) {
    assert.equal(edgesSelfIntersect(shape.points), false, shape.name);
    assert.ok(shoelace(shape.points) > 0.2, shape.name);
  }
});

test("daily shapes are deterministic and cuttable", () => {
  const a = dailyShapes("2026-12-20");
  const b = dailyShapes("2026-12-20");
  assert.equal(a.length, 5);
  assert.deepEqual(
    a.map((shape) => shape.name),
    b.map((shape) => shape.name),
  );
  const shape = a[0];
  const split = splitPolygon(
    shape.points,
    { x: -2, y: 0.1 },
    { x: 2, y: -0.2 },
  );
  assert.equal(split.ok, true, shape.name);
});

test("mirror sends an east beam north or south", () => {
  assert.equal(reflectDir(2, 0), 0);
  assert.equal(reflectDir(2, 1), 4);
});

test("handcrafted harbours solve and punish a wrong heading", () => {
  for (const def of DAILY_BOARDS) {
    const solved = evaluate(
      def,
      def.rotators.map((rotator) => rotator.rot),
    );
    assert.equal(solved.solved, true, def.name);
    assert.equal(solved.reefsHit, 0, def.name);
  }
  const wrong = evaluate(CALM_COVE, [3]);
  assert.equal(wrong.solved, false);
  assert.ok(wrong.reefsHit > 0);
});

test("thirty UTC days of Night Signal are solvable", () => {
  for (let day = 0; day < 30; day++) {
    const key = new Date(Date.UTC(2026, 11, 18 + day)).toISOString().slice(0, 10);
    const boards = dailyBoards(key);
    assert.equal(boards.length, 3);
    for (const board of boards) {
      assert.ok(board.par >= 1, `${board.def.name} ${key}`);
      assert.equal(evaluate(board.def, board.rots).solved, false);
      const solution = evaluate(
        board.def,
        board.def.rotators.map((rotator) => rotator.rot),
      );
      assert.equal(solution.solved, true);
    }
  }
});

test("practice harbours are solvable", () => {
  for (let seed = 1; seed <= 12; seed++) {
    const board = generatePractice(seed * 997);
    assert.ok(board.par >= 1);
    assert.equal(
      evaluate(
        board.def,
        board.def.rotators.map((rotator) => rotator.rot),
      ).solved,
      true,
    );
  }
});

test("shallow stones skip and steep stones plunk", () => {
  const gentle = anglePowerToVelocity((28 * Math.PI) / 180, 0.86);
  const good = simulateThrow(gentle.vx, gentle.vy, [{ x: 500, r: 30 }]);
  assert.ok(good.skips >= 2 && good.skips <= 9, `skips ${good.skips}`);
  const steep = anglePowerToVelocity((70 * Math.PI) / 180, 0.7);
  const bad = simulateThrow(steep.vx, steep.vy, []);
  assert.equal(bad.skips, 0);
  const scored = scoreThrow(good);
  assert.ok(scored.points > 40);
  assert.ok(scored.meters > 3);
});
