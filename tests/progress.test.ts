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
        return nextResolve(specifier, context);
      }
    `),
  pathToFileURL("./"),
);

type MemoryStorage = {
  store: Map<string, string>;
  localStorage: {
    getItem: (key: string) => string | null;
    setItem: (key: string, value: string) => void;
    removeItem: (key: string) => void;
    clear: () => void;
  };
};

function installMemoryStorage(): MemoryStorage {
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
    value: { localStorage },
  });
  return { store, localStorage };
}

async function loadProgress() {
  return import("../src/lib/progress");
}

test("streak starts at 1 on the first recorded day", async () => {
  installMemoryStorage();
  const { nextStreakRecord, noteDailyPlay, readStreak, STREAK_KEY } = await loadProgress();
  assert.deepEqual(nextStreakRecord(null, "2026-12-24"), { count: 1, lastDay: "2026-12-24" });
  noteDailyPlay("2026-12-24");
  assert.equal(readStreak("2026-12-24"), 1);
  const stored = JSON.parse(window.localStorage.getItem(STREAK_KEY) ?? "null") as { count: number; lastDay: string };
  assert.deepEqual(stored, { count: 1, lastDay: "2026-12-24" });
});

test("a consecutive day increments the streak", async () => {
  installMemoryStorage();
  const { noteDailyPlay, readStreak } = await loadProgress();
  noteDailyPlay("2026-12-23");
  noteDailyPlay("2026-12-24");
  assert.equal(readStreak("2026-12-24"), 2);
});

test("playing twice on the same day does not double-increment", async () => {
  installMemoryStorage();
  const { noteDailyPlay, readStreak, recordDailyCompletion } = await loadProgress();
  noteDailyPlay("2026-12-24");
  noteDailyPlay("2026-12-24");
  recordDailyCompletion("skim", "2026-12-24");
  recordDailyCompletion("one-cut", "2026-12-24");
  assert.equal(readStreak("2026-12-24"), 1);
});

test("a missed day resets the streak to 1", async () => {
  installMemoryStorage();
  const { noteDailyPlay, readStreak } = await loadProgress();
  noteDailyPlay("2026-12-22");
  noteDailyPlay("2026-12-23");
  assert.equal(readStreak("2026-12-23"), 2);
  assert.equal(readStreak("2026-12-25"), 0);
  noteDailyPlay("2026-12-25");
  assert.equal(readStreak("2026-12-25"), 1);
});

test("playedToday tracks all daily slugs and stays backwards compatible with bests", async () => {
  const memory = installMemoryStorage();
  const { readDailyProgress, recordDailyCompletion, readPlayedToday, DAILY_SLUGS } = await loadProgress();

  memory.localStorage.setItem("playdrop-skim-2026-12-24", "4200");
  assert.deepEqual(readPlayedToday("2026-12-24"), ["skim"]);

  let progress = recordDailyCompletion("one-cut", "2026-12-24");
  assert.deepEqual(JSON.parse(memory.localStorage.getItem("playdrop-played-2026-12-24") ?? "null"), [
    "skim",
    "one-cut",
  ]);
  assert.deepEqual(progress.playedToday, ["skim", "one-cut"]);
  assert.deepEqual(progress.remainingSlugs, ["night-signal", "sugarline"]);
  assert.equal(progress.allDone, false);
  assert.equal(progress.streak, 1);

  progress = recordDailyCompletion("night-signal", "2026-12-24");
  assert.deepEqual(progress.playedToday, ["skim", "one-cut", "night-signal"]);
  assert.deepEqual(progress.remainingSlugs, ["sugarline"]);
  assert.equal(progress.allDone, false);

  progress = recordDailyCompletion("sugarline", "2026-12-24");
  assert.deepEqual(progress.playedToday, ["skim", "one-cut", "night-signal", "sugarline"]);
  assert.deepEqual(progress.remainingSlugs, []);
  assert.equal(progress.allDone, true);

  progress = recordDailyCompletion("skim", "2026-12-24");
  assert.deepEqual(progress.playedToday, ["skim", "one-cut", "night-signal", "sugarline"]);
  assert.equal(readDailyProgress("2026-12-24").playedToday.length, DAILY_SLUGS.length);
});

test("Play next routes to an unplayed game, then archive when every daily is done", async () => {
  installMemoryStorage();
  const { playNextTarget, nextUnplayedSlug, DAILY_SLUGS } = await loadProgress();

  assert.equal(nextUnplayedSlug([], "one-cut"), "skim");
  assert.deepEqual(playNextTarget([], "one-cut"), {
    kind: "game",
    slug: "skim",
    title: "SKIM",
    href: "/games/skim",
  });

  assert.equal(nextUnplayedSlug(["one-cut"], "one-cut"), "skim");
  assert.deepEqual(playNextTarget(["one-cut"], "one-cut"), {
    kind: "game",
    slug: "skim",
    title: "SKIM",
    href: "/games/skim",
  });

  assert.equal(nextUnplayedSlug(["skim", "one-cut"], "one-cut"), "night-signal");
  assert.deepEqual(playNextTarget(["skim", "one-cut"], "skim"), {
    kind: "game",
    slug: "night-signal",
    title: "NIGHT SIGNAL",
    href: "/games/night-signal",
  });

  assert.equal(nextUnplayedSlug(["skim", "one-cut", "night-signal"], "night-signal"), "sugarline");
  assert.deepEqual(playNextTarget(["skim", "one-cut", "night-signal"], "night-signal"), {
    kind: "game",
    slug: "sugarline",
    title: "SUGARLINE",
    href: "/games/sugarline",
  });

  assert.equal(nextUnplayedSlug(["skim", "one-cut", "night-signal", "sugarline"], "sugarline"), null);
  assert.deepEqual(playNextTarget(["skim", "one-cut", "night-signal", "sugarline"], "sugarline"), {
    kind: "done",
    href: "/archive",
    label: `All ${DAILY_SLUGS.length} done today`,
  });
});
