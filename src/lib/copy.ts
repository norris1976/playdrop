/** Cabinet header label. Practice replaces the daily index. */
export function cabinetHeaderLabel(mode: "daily" | "practice", day: number | null): string {
  if (mode === "practice") return "PRACTICE";
  if (day === null) return "DAILY #—";
  return `DAILY #${day}`;
}

export function countNoun(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
