/** 1860 → "31h", 90 → "1.5h": the hours as a fan says them in a playlist description. */
export function formatHours(minutes: number): string {
  const hours = Math.round(minutes / 6) / 10;
  return `${Number.isInteger(hours) ? hours : hours.toFixed(1)}h`;
}
