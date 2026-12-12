// Rules 5 and 6: the five minutes with the most clips, and the song that was playing.
import type { Slot } from '../../types';
import type { RecapData, SongWindow } from '../types';
import { WALK, type Placed } from './placement';
import { median, MINUTE, most, ms } from './time';

const WINDOW = 5 * MINUTE;
export const MIN_PEAK = 3;

type Found = { peak: NonNullable<RecapData['peak']>; set: Slot | null; median: number };

/** Ties go to the later window. Null with fewer clips than minClips in it. */
export function findPeak(placed: Placed[], minClips = MIN_PEAK): Found | null {
  let best: Placed[] = [];
  placed.forEach((first, i) => {
    const window = placed.slice(i).filter((p) => p.at < first.at + WINDOW);
    if (window.length >= best.length) best = window;
  });
  if (best.length < minClips) return null;
  const set = most(best.flatMap((p) => (p.set ? [p.set] : [])));
  const stage = set?.stage ?? most(best.flatMap((p) => (p.zone && p.zone !== WALK ? [p.zone] : [])));
  return {
    peak: { t: best[0].t, night: best[0].night, count: best.length, stage, artist: set?.artist ?? null },
    set,
    median: median(best.map((p) => p.at)),
  };
}

/** The song whose estimated time holds the middle of the peak, and its neighbours in the setlist. */
export function guessSong(set: Slot | null, at: number, setlists: Record<number, SongWindow[]>): RecapData['songGuess'] {
  const songs = set ? setlists[set.id] ?? [] : [];
  const i = songs.findIndex((s) => ms(s.startsAt) <= at && at < ms(s.endsAt));
  if (!set || i < 0) return undefined;
  return {
    title: songs[i].title,
    artist: set.artist,
    alternatives: [songs[i - 1], songs[i + 1]].flatMap((s) => (s ? [s.title] : [])),
  };
}
