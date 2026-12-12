// Pure helpers for the organizer dashboard (C4), tested on their own.
import type { ConcertStat } from '../types';

/** The top list shows this many sets: the headliners and the surprises, not the whole program. */
export const TOP_CONCERTS = 15;

/** Most fans first; sets hidden for privacy (null) go last, they can't be ranked. */
export function topConcerts(stats: ConcertStat[], n = TOP_CONCERTS): ConcertStat[] {
  return [...stats]
    .sort((a, b) => (b.fans ?? -1) - (a.fans ?? -1) || a.slot.startsAt.localeCompare(b.slot.startsAt))
    .slice(0, n);
}

/** Share of the strongest value, 0–100, for a bar width or a heatmap cell. */
export function percentOf(value: number, max: number): number {
  return max > 0 ? Math.round((value / max) * 100) : 0;
}

/** The highest number in a heatmap, ignoring hidden cells. */
export function maxOf(values: (number | null)[][]): number {
  return values.reduce((m, row) => row.reduce<number>((n, v) => (v != null && v > n ? v : n), m), 0);
}

/** 1_920_000 → "1.9M", 21_340 → "21,340": big numbers readable from the back of the room. */
export function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  return n.toLocaleString('en-US');
}
