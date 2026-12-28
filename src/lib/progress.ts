import { shiftDateKey } from "@/lib/clock";
import { utcDateKey } from "@/lib/daily";
import { readJson, readNumber, writeJson } from "@/lib/storage";

/** Daily bests already live under these prefixes. Do not rename them. */
const DAILY_PREFIX: Record<string, string> = {
  skim: "playdrop-skim",
  "one-cut": "playdrop-one-cut",
  "night-signal": "playdrop-signal",
  sugarline: "playdrop-sugarline",
};

export const DAILY_SLUGS = ["skim", "one-cut", "night-signal", "sugarline"] as const;
export type DailySlug = (typeof DAILY_SLUGS)[number];

export const DAILY_TITLES: Record<DailySlug, string> = {
  skim: "SKIM",
  "one-cut": "ONE CUT",
  "night-signal": "NIGHT SIGNAL",
  sugarline: "SUGARLINE",
};

export const STREAK_KEY = "playdrop-streak";
export const PLAYED_PREFIX = "playdrop-played";

export type StreakRecord = { count: number; lastDay: string };

export type DailyProgress = {
  streak: number;
  playedToday: DailySlug[];
  remainingSlugs: DailySlug[];
  allDone: boolean;
};

export type PlayNextTarget =
  | { kind: "game"; slug: DailySlug; title: string; href: string }
  | { kind: "done"; href: "/archive"; label: string };

export function isDailySlug(value: string): value is DailySlug {
  return (DAILY_SLUGS as readonly string[]).includes(value);
}

export function dailyStorageKey(slug: string, dateKey = utcDateKey()): string | null {
  const prefix = DAILY_PREFIX[slug];
  if (!prefix) return null;
  return `${prefix}-${dateKey}`;
}

export function playedStorageKey(dateKey = utcDateKey()): string {
  return `${PLAYED_PREFIX}-${dateKey}`;
}

export function readDailyBest(slug: string, dateKey = utcDateKey()): number | null {
  const key = dailyStorageKey(slug, dateKey);
  if (!key) return null;
  return readNumber(key);
}

function uniqueDailySlugs(values: readonly string[]): DailySlug[] {
  const seen = new Set<DailySlug>();
  for (const value of values) {
    if (isDailySlug(value)) seen.add(value);
  }
  return DAILY_SLUGS.filter((slug) => seen.has(slug));
}

/** Played set from the dedicated key, plus any daily bests already stored. */
export function mergePlayedToday(stored: readonly string[], bests: readonly string[]): DailySlug[] {
  return uniqueDailySlugs([...stored, ...bests]);
}

export function remainingDailySlugs(playedToday: readonly DailySlug[]): DailySlug[] {
  return DAILY_SLUGS.filter((slug) => !playedToday.includes(slug));
}

function readStoredPlayed(dateKey: string): DailySlug[] {
  const stored = readJson<unknown>(playedStorageKey(dateKey));
  if (!Array.isArray(stored)) return [];
  return uniqueDailySlugs(stored.filter((item): item is string => typeof item === "string"));
}

function readBestPlayed(dateKey: string): DailySlug[] {
  return DAILY_SLUGS.filter((slug) => readDailyBest(slug, dateKey) !== null);
}

export function readPlayedToday(dateKey = utcDateKey()): DailySlug[] {
  return mergePlayedToday(readStoredPlayed(dateKey), readBestPlayed(dateKey));
}

export function todayPlayedCount(dateKey = utcDateKey()): { played: number; total: number } {
  return { played: readPlayedToday(dateKey).length, total: DAILY_SLUGS.length };
}

export function streakFromRecord(data: StreakRecord | null, today = utcDateKey()): number {
  if (!data || !Number.isFinite(data.count) || data.count < 1) return 0;
  if (data.lastDay === today || data.lastDay === shiftDateKey(today, -1)) return data.count;
  return 0;
}

export function readStreak(today = utcDateKey()): number {
  return streakFromRecord(readJson<StreakRecord>(STREAK_KEY), today);
}

/** Next streak after a play on `today`. Same-day calls keep the current count. */
export function nextStreakRecord(data: StreakRecord | null, today: string): StreakRecord {
  if (data?.lastDay === today && Number.isFinite(data.count) && data.count > 0) {
    return { count: data.count, lastDay: today };
  }
  const yesterday = shiftDateKey(today, -1);
  const count =
    data && data.lastDay === yesterday && Number.isFinite(data.count) && data.count > 0 ? data.count + 1 : 1;
  return { count, lastDay: today };
}

/** Records that a UTC day was played. Same-day calls do not increment. */
export function noteDailyPlay(today = utcDateKey()) {
  const next = nextStreakRecord(readJson<StreakRecord>(STREAK_KEY), today);
  writeJson(STREAK_KEY, next satisfies StreakRecord);
}

export function readDailyProgress(today = utcDateKey()): DailyProgress {
  const playedToday = readPlayedToday(today);
  const remainingSlugs = remainingDailySlugs(playedToday);
  return {
    streak: readStreak(today),
    playedToday,
    remainingSlugs,
    allDone: remainingSlugs.length === 0,
  };
}

/**
 * Marks a daily game complete for `today` and updates the streak on the first
 * finish of that UTC day. Practice runs must not call this.
 */
export function recordDailyCompletion(slug: DailySlug, today = utcDateKey()): DailyProgress {
  const played = readPlayedToday(today);
  if (!played.includes(slug)) {
    writeJson(playedStorageKey(today), [...played, slug]);
  }
  noteDailyPlay(today);
  return readDailyProgress(today);
}

/** First unplayed daily game, preferring one other than `current` when possible. */
export function nextUnplayedSlug(playedToday: readonly DailySlug[], current?: DailySlug): DailySlug | null {
  const remaining = remainingDailySlugs(playedToday);
  if (remaining.length === 0) return null;
  if (current) {
    const other = remaining.find((slug) => slug !== current);
    if (other) return other;
  }
  return remaining[0] ?? null;
}

export function playNextTarget(playedToday: readonly DailySlug[], current?: DailySlug): PlayNextTarget {
  const slug = nextUnplayedSlug(playedToday, current);
  if (!slug) return { kind: "done", href: "/archive", label: `All ${DAILY_SLUGS.length} done today` };
  return { kind: "game", slug, title: DAILY_TITLES[slug], href: `/games/${slug}` };
}

export function streakLabel(streak: number): string {
  const days = Math.max(1, streak);
  return days === 1 ? "1-day streak" : `${days}-day streak`;
}
