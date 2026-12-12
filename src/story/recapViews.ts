// What screens 7, 8, 9 and 11 read out of a recap.
import type { Recap, Shot, Stage } from '../types';

const DAY = 24 * 60;
const NOON = 12 * 60;
/** The clock starts here and runs to the last photo. */
const NIGHT_START = 21 * 60;
/** For a last photo taken before that, how far back the clock starts instead. */
const SHORT_RUN = 3 * 60;
/** From this time on, the fan saw the sun come up. */
const SUNRISE = DAY + 4 * 60 + 30;
/** The peak moment's window. */
const PEAK_MINUTES = 5;

export const stageLabel = (stage: string) => stage.replace(/\s+stage$/i, '');

/** Stages by time spent, longest first. */
export function stagesByTime(recap: Recap): { stage: string; minutes: number }[] {
  return Object.entries(recap.minutesByStage)
    .map(([stage, minutes]) => ({ stage, minutes }))
    .sort((a, b) => b.minutes - a.minutes);
}

export function artistsAt(recap: Recap, stage: string): string[] {
  return [...new Set(recap.concerts.filter((c) => c.slot.stage === stage).map((c) => c.slot.artist))];
}

/** Where each stage sits on the map, in percent, from its GPS position. North is up. */
export function mapPositions(stages: Stage[]): Map<string, { x: number; y: number }> {
  const span = (values: number[]) => ({ min: Math.min(...values), size: Math.max(...values) - Math.min(...values) });
  const lat = span(stages.map((s) => s.lat));
  const lng = span(stages.map((s) => s.lng));
  // kept away from the edges, so spots and labels stay inside the map
  const place = (value: number, { min, size }: { min: number; size: number }) => (size ? (value - min) / size : .5);
  return new Map(stages.map((s) => [s.name, {
    x: 22 + place(s.lng, lng) * 56,
    y: 72 - place(s.lat, lat) * 40,
  }]));
}

/** Days since 1970 of the festival day a local time belongs to: a day runs from noon to noon. */
export function festivalDay(at: string): number {
  return Math.floor((Date.parse(`${at.slice(0, 19)}Z`) - NOON * 60_000) / (DAY * 60_000));
}

/** 1-based night of a time, counted from the last photo's night. */
export function nightOf(recap: Recap, at: string): number {
  return recap.latestPhoto.night - (festivalDay(recap.latestPhoto.at) - festivalDay(at));
}

/** The artists the fan spent the most time with, each with where and when they saw them longest. */
export function topArtists(recap: Recap, count: number): { artist: string; stage: string; night: number }[] {
  const byArtist = new Map<string, { total: number; longest: number; stage: string; night: number }>();
  for (const { slot, minutes } of recap.concerts) {
    const seen = byArtist.get(slot.artist) ?? { total: 0, longest: -1, stage: '', night: 0 };
    seen.total += minutes;
    if (minutes > seen.longest) Object.assign(seen, { longest: minutes, stage: slot.stage, night: nightOf(recap, slot.startsAt) });
    byArtist.set(slot.artist, seen);
  }
  return [...byArtist]
    .sort(([, a], [, b]) => b.total - a.total)
    .slice(0, count)
    .map(([artist, { stage, night }]) => ({ artist, stage, night }));
}

const minuteOfDay = (at: string) => Number(at.slice(11, 13)) * 60 + Number(at.slice(14, 16));

/** The night's clock, in minutes since its first midnight: after midnight counts past 24h. */
export function nightRun(latestAt: string): { from: number; to: number; sunrise: boolean } {
  const minute = minuteOfDay(latestAt);
  const to = minute < NOON ? minute + DAY : minute;
  return { from: to > NIGHT_START ? NIGHT_START : to - SHORT_RUN, to, sunrise: to >= SUNRISE };
}

export function clockAt(from: number, to: number, progress: number): string {
  const minute = Math.round(from + (to - from) * progress) % DAY;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`;
}

/** Up to `count` shots for the peak stack: the ones from the peak window first. */
export function peakShots(shots: Shot[], peakAt: string, count: number): Shot[] {
  const start = minuteOfDay(peakAt);
  const inPeak = ({ time }: Shot) => {
    if (!time) return false;
    const minute = Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
    return (minute - start + DAY) % DAY <= PEAK_MINUTES;
  };
  return [...shots.filter(inPeak), ...shots.filter((s) => !inPeak(s))].slice(0, count);
}
