// Rules 1 and 2: which stage and set a clip belongs to, and which one the fan has to place.
// Same rules as the backend's PhotoMatcher, so that the story and the saved recap agree on the sets.
import { distanceMeters } from '../../map/mapTransform';
import type { Slot, Stage } from '../../types';
import type { Item, RecapData } from '../types';
import { dayOf, MINUTE, ms } from './time';

/** Fans arrive early and stay for the last song: a set owns this much before and after it. */
const GRACE = 15 * MINUTE;

/** Somewhere at the festival, away from every stage and zone. */
export const WALK = 'walk';

/** zone: a stage, another place on the map, WALK, or null when nothing tells where it was. */
export type Placed = Item & { at: number; night: number; zone: string | null; set: Slot | null; options: Slot[] };

const hasGps = (item: Item): item is Item & { lat: number; lng: number } => item.lat != null && item.lng != null;

/** How long before or after a set; 0 while it plays. */
const outside = (slot: Slot, at: number) => Math.max(0, ms(slot.startsAt) - at, at - ms(slot.endsAt));

/**
 * In time order. Clips from outside the festival are left out, like the backend does.
 * @param firstDay dayOf() of night 1
 */
export function placeAll(items: Item[], stages: Stage[], lineup: Slot[], choices: Record<string, number>,
  firstDay: number, nights: number): Placed[] {
  const music = new Set(stages.filter((s) => s.type === 'STAGE').map((s) => s.name));
  const sets = lineup.filter((slot) => music.has(slot.stage));

  return items.map((item): Placed => {
    const at = ms(item.t);
    const options = sets.filter((s) => outside(s, at) <= GRACE).sort((a, b) => outside(a, at) - outside(b, at));
    const placed = { ...item, at, night: dayOf(at) - firstDay + 1, options };

    if (hasGps(item)) {
      const meters = (stage: Stage) => distanceMeters(stage.lat, stage.lng, item.lat, item.lng);
      const near = stages.filter((s) => meters(s) <= s.radiusMeters).sort((a, b) => meters(a) - meters(b));
      const playing = near.find((s) => options.some((slot) => slot.stage === s.name));
      const zone = playing ?? near.find((s) => s.type === 'STAGE') ?? near[0];
      return { ...placed, zone: zone?.name ?? WALK, set: options.find((slot) => slot.stage === playing?.name) ?? null };
    }
    const set = options.length === 1 ? options[0] : options.find((s) => s.id === choices[item.id]) ?? null;
    return { ...placed, zone: set?.stage ?? null, set };
  }).filter((p) => p.night >= 1 && p.night <= nights).sort((a, b) => a.at - b.at);
}

/** The first picked clip with no GPS that two stages could claim. */
export function unplacedClip(placed: Placed[]): RecapData['unplacedClip'] {
  for (const clip of placed) {
    if (clip.zone !== null || !clip.picked) continue;
    const [first] = clip.options;
    const second = clip.options.find((s) => s.stage !== first.stage);
    if (second) return { id: clip.id, t: clip.t, candidates: [first, second] };
  }
  return undefined;
}
