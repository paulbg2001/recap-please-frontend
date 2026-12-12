// Festival-local times as numbers. Read as if they were UTC, so that the phone's own time zone never matters.
export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

/** "2026-07-08T23:41:05" → milliseconds. */
export const ms = (at: string) => Date.parse(`${at.slice(0, 19)}Z`);
export const iso = (at: number) => new Date(at).toISOString().slice(0, 19);
/** A festival day runs from noon to noon: the number of the day it started on, since 1970. */
export const dayOf = (at: number) => Math.floor((at - 12 * HOUR) / DAY);
/** Minutes since midnight. */
export const clockMinutes = (at: number) => Math.floor((at % DAY) / MINUTE);

export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** The value seen most often; on a tie, the one seen first. */
export function most<T>(values: T[]): T | null {
  const counts = new Map<T, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts].reduce<[T, number] | null>((best, entry) => (best && best[1] >= entry[1] ? best : entry), null)?.[0] ?? null;
}
