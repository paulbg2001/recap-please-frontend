// Rule 9: the set the fan most likely forgot.
import type { RecapData } from '../types';
import type { Placed } from './placement';
import { clockMinutes, MINUTE, ms } from './time';

const MIN_SCORE = 3;
const SHORT_STAY = 15;
/** A single clip says the fan was there about this long, as in rule 3. */
const ONE_CLIP = 10;
/** 01:30 to 05:00, in minutes since midnight. */
const LATE = { from: 90, to: 300 };

/** @param favourites undefined when the app does not know them; that signal then counts for nothing */
export function rememberThis(placed: Placed[], nights: number, favourites?: string[]): RecapData['rememberThis'] {
  const bySet = new Map<number, Placed[]>();
  for (const p of placed) if (p.set) bySet.set(p.set.id, [...(bySet.get(p.set.id) ?? []), p]);

  let best: RecapData['rememberThis'];
  for (const clips of bySet.values()) {
    const { set, night, t, at } = clips[0];
    if (!set) continue;
    const last = Math.max(...clips.map((c) => c.at + (c.durationSec ?? 0) * 1000));
    const minutes = Math.max(ONE_CLIP, Math.round((last - at) / MINUTE));
    const start = clockMinutes(ms(set.startsAt));
    const clip = clips.find((c) => c.picked);
    const score = Number(clips.length <= 2)
      + Number(minutes < SHORT_STAY)
      + Number((start >= LATE.from && start < LATE.to) || night === nights)
      + Number(favourites !== undefined && !favourites.includes(set.artist))
      + Number(!clip);
    // Sets come in time order: on a tie the later one wins
    if (score >= MIN_SCORE && score >= (best?.score ?? 0)) {
      best = { clipId: clip?.id, t, night, stage: set.stage, artist: set.artist, minutes, items: clips.length, score };
    }
  }
  return best;
}
