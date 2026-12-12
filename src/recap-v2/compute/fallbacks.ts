// What the tracks show when the clips can't fill the rules: the sets the saved recap holds. Measured too, never made up.
import type { Recap } from '../../types';
import type { RecapData } from '../types';
import type { Placed } from './placement';
import { dayOf, ms } from './time';

/** One point per set, where and when the fan's first clip of it was. */
export function setsAsPlaced(recap: Recap, firstDay: number): Placed[] {
  return recap.concerts.map(({ slot, firstPhotoAt }): Placed => {
    const at = ms(firstPhotoAt);
    return {
      id: `set${slot.id}`, kind: 'photo', t: firstPhotoAt, picked: false,
      at, night: dayOf(at) - firstDay + 1, zone: slot.stage, set: slot, options: [slot],
    };
  }).sort((a, b) => a.at - b.at);
}

/** The shortest visit: the set most likely forgotten when no set passes rule 9. */
export function shortestVisit(recap: Recap, placed: Placed[], firstDay: number): RecapData['rememberThis'] {
  const [first, ...rest] = recap.concerts;
  if (!first) return undefined;
  const { slot, minutes, photos, firstPhotoAt } = rest.reduce((a, b) => (b.minutes < a.minutes ? b : a), first);
  return {
    clipId: placed.find((p) => p.picked && p.set?.id === slot.id)?.id,
    t: firstPhotoAt, night: dayOf(ms(firstPhotoAt)) - firstDay + 1, stage: slot.stage, artist: slot.artist, minutes, items: photos, score: 0,
  };
}
