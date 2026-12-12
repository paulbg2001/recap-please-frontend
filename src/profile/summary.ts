// The fan's numbers, added up from the recaps saved on this device.
import { festivalDay } from '../story/recapViews';
import type { ConcertSnapshot, RecapSnapshot } from './history';

export type Summary = {
  /** By minutes at their concerts, not by anything played on Spotify. */
  topArtist: { artist: string; minutes: number } | null;
  sets: number;
  minutes: number;
  nights: number;
  festivals: number;
};
export type Season = { year: number; summary: Summary; cards: RecapSnapshot[] };

/** A fan can make several recaps of one festival: a set that is in more of them counts once, with its longest stay. */
function distinctConcerts(history: RecapSnapshot[]): ConcertSnapshot[] {
  const bySet = new Map<string, ConcertSnapshot>();
  for (const concert of history.flatMap((r) => r.concerts)) {
    const key = JSON.stringify([concert.artist, concert.stage, concert.startsAt]);
    const seen = bySet.get(key);
    if (!seen || concert.minutes > seen.minutes) bySet.set(key, concert);
  }
  return [...bySet.values()].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

export function summarize(history: RecapSnapshot[]): Summary {
  const concerts = distinctConcerts(history);
  const byArtist = new Map<string, number>();
  for (const { artist, minutes } of concerts) byArtist.set(artist, (byArtist.get(artist) ?? 0) + minutes);
  // On a tie, the one seen first
  const [top] = [...byArtist].sort((a, b) => b[1] - a[1]);
  return {
    topArtist: top ? { artist: top[0], minutes: top[1] } : null,
    sets: concerts.length,
    minutes: concerts.reduce((sum, c) => sum + c.minutes, 0),
    nights: new Set(concerts.map((c) => festivalDay(c.startsAt))).size,
    festivals: new Set(history.map((r) => `${r.festival} ${r.year}`)).size,
  };
}

/** Only years with a recap, newest first; cards newest first too. */
export function seasons(history: RecapSnapshot[]): Season[] {
  const years = [...new Set(history.map((r) => r.year))].sort((a, b) => b - a);
  return years.map((year) => {
    const recaps = history.filter((r) => r.year === year);
    return { year, summary: summarize(recaps), cards: [...recaps].sort((a, b) => b.earnedAt.localeCompare(a.earnedAt)) };
  });
}
