import { shiftDateKey } from "@/lib/clock";
import { utcDateKey } from "@/lib/daily";
import { readJson, readNumber, writeJson } from "@/lib/storage";

/** Daily bests already live under these prefixes. Do not rename them. */
const DAILY_PREFIX: Record<string, string> = {
  skim: "playdrop-skim",
  "one-cut": "playdrop-one-cut",
  "night-signal": "playdrop-signal",
};

export const STREAK_KEY = "playdrop-streak";

export type StreakRecord = { count: number; lastDay: string };

export function dailyStorageKey(slug: string, dateKey = utcDateKey()): string | null {
  const prefix = DAILY_PREFIX[slug];
  if (!prefix) return null;
  return `${prefix}-${dateKey}`;
}

export function readDailyBest(slug: string, dateKey = utcDateKey()): number | null {
  const key = dailyStorageKey(slug, dateKey);
  if (!key) return null;
  return readNumber(key);
}

export function todayPlayedCount(dateKey = utcDateKey()): { played: number; total: number } {
  const slugs = Object.keys(DAILY_PREFIX);
  const played = slugs.filter((slug) => readDailyBest(slug, dateKey) !== null).length;
  return { played, total: slugs.length };
}

export function readStreak(today = utcDateKey()): number {
  const data = readJson<StreakRecord>(STREAK_KEY);
  if (!data || !Number.isFinite(data.count) || data.count < 1) return 0;
  if (data.lastDay === today || data.lastDay === shiftDateKey(today, -1)) return data.count;
  return 0;
}

/** Records that a UTC day was played. Same-day calls do not increment. */
export function noteDailyPlay(today = utcDateKey()) {
  const data = readJson<StreakRecord>(STREAK_KEY);
  if (data?.lastDay === today && data.count > 0) return;
  const yesterday = shiftDateKey(today, -1);
  const count = data?.lastDay === yesterday && data.count > 0 ? data.count + 1 : 1;
  writeJson(STREAK_KEY, { count, lastDay: today } satisfies StreakRecord);
}
