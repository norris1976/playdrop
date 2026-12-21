/** UTC clocks for the hub. Puzzle seeds stay in `daily.ts`. */

export function msUntilNextUtcMidnight(now: number): number {
  const date = new Date(now);
  const next = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 1);
  return Math.max(0, next - now);
}

/** Next Friday 00:00 UTC. A timestamp already on Friday counts the following Friday. */
export function msUntilNextFridayUtc(now: number): number {
  const date = new Date(now);
  const day = date.getUTCDay();
  let add = (5 - day + 7) % 7;
  if (add === 0) add = 7;
  const target = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + add);
  return Math.max(0, target - now);
}

export function formatHms(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, "0")).join(":");
}

export function shiftDateKey(dateKey: string, days: number): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, (month || 1) - 1, day || 1));
  date.setUTCDate(date.getUTCDate() + days);
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatDayHour(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(total / 86_400);
  const hours = Math.floor((total % 86_400) / 3600);
  return `${days}d ${hours}h`;
}
