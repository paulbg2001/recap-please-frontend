// Rule 3: how long the fan was at each place, from the gaps between consecutive clips.
import { WALK, type Placed } from './placement';
import { MINUTE } from './time';

/** A longer gap says nothing about where the fan was in between. */
const MAX_GAP = 45;
/** A clip with no neighbour at the same place. */
const ISOLATED = 10;

/** Minutes per place. Neighbours count only within the same night. */
export function zoneMinutes(placed: Placed[]): Map<string, number> {
  const known = placed.filter((p) => p.zone !== null);
  const together = (a?: Placed, b?: Placed) => !!a && !!b && a.zone === b.zone && a.night === b.night;
  const minutes = new Map<string, number>();
  known.forEach((clip, i) => {
    if (clip.zone === null || clip.zone === WALK) return;
    let add = 0;
    if (together(clip, known[i + 1])) add = Math.min(MAX_GAP, (known[i + 1].at - clip.at) / MINUTE);
    else if (!together(known[i - 1], clip)) add = ISOLATED;
    minutes.set(clip.zone, (minutes.get(clip.zone) ?? 0) + add);
  });
  return minutes;
}
