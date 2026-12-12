// The heatmap runs from the first set to the last, days included: hundreds of 30-minute columns.
// Shown one festival night at a time, trimmed to the hours with a crowd, it fits a card and reads at a glance.
import type { Heatmap } from '../types';
import { nightOf } from './nights';

export type HeatmapNight = { night: string; times: string[]; values: (number | null)[][]; fans: number };

/** Each festival night (noon to noon) on its own, without the empty hours at either end. Nights with nobody are left out. */
export function heatmapNights(heatmap: Heatmap): HeatmapNight[] {
  const byNight = new Map<string, number[]>();
  heatmap.times.forEach((time, t) => {
    const night = nightOf(time);
    byNight.set(night, [...(byNight.get(night) ?? []), t]);
  });
  const crowded = (t: number) => heatmap.values.some((row) => row[t] != null && row[t]! > 0);

  return [...byNight.entries()].flatMap(([night, columns]) => {
    const first = columns.findIndex(crowded);
    if (first < 0) return [];
    const last = columns.findLastIndex(crowded);
    const kept = columns.slice(first, last + 1);
    const values = heatmap.values.map((row) => kept.map((t) => row[t] ?? null));
    const fans = values.reduce((sum, row) => sum + row.reduce<number>((n, v) => n + (v ?? 0), 0), 0);
    return [{ night, times: kept.map((t) => heatmap.times[t]), values, fans }];
  });
}

/** "2026-07-08T21:30:00" → "21:30". */
export const clockOf = (time: string) => time.slice(11, 16);

/** The night the organizer picked or, until then, the busiest one. undefined: nobody on any night. */
export function pickNight(nights: HeatmapNight[], picked: string | null): HeatmapNight | undefined {
  return nights.find((n) => n.night === picked)
    ?? nights.reduce<HeatmapNight | undefined>((best, n) => (!best || n.fans > best.fans ? n : best), undefined);
}
