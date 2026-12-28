import assert from "node:assert/strict";
import { test } from "node:test";
import { cabinetHeaderLabel, countNoun } from "../src/lib/copy";

test("SUGARLINE result nouns pluralise", () => {
  assert.equal(countNoun(1, "gate"), "1 gate");
  assert.equal(countNoun(2, "gate"), "2 gates");
  assert.equal(countNoun(1, "boost"), "1 boost");
  assert.equal(countNoun(2, "boost"), "2 boosts");
  assert.equal(countNoun(0, "gate"), "0 gates");
});

test("practice mode cabinet header says PRACTICE", () => {
  assert.equal(cabinetHeaderLabel("practice", 11), "PRACTICE");
  assert.equal(cabinetHeaderLabel("daily", 11), "DAILY #11");
  assert.equal(cabinetHeaderLabel("daily", null), "DAILY #—");
});
