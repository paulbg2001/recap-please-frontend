// Rules 13–15: the stats, the nickname made from the strongest two, and the rank among everyone.
import { distanceMeters } from '../../map/mapTransform';
import type { FestivalCard, Slot, Stage } from '../../types';
import type { Aggregates, Animal, Nickname, AnyStatKey, Rank, RecapData, Stat, StatKey, Tier } from '../types';
import type { Placed } from './placement';
import { clockMinutes, MINUTE } from './time';

const STATS: Record<AnyStatKey, { label: string; animal: Animal; adjective: string }> = {
  lateNight: { label: 'Late night', animal: 'Wolf', adjective: 'Midnight' },
  headliners: { label: 'Headliners', animal: 'Lion', adjective: 'Electric' },
  frontRow: { label: 'Front row', animal: 'Tiger', adjective: 'Fearless' },
  distance: { label: 'Distance', animal: 'Cheetah', adjective: 'Wild' },
  loyalty: { label: 'Loyalty', animal: 'Lion', adjective: 'Loyal' },
  allDays: { label: 'Nights out', animal: 'Wolf', adjective: 'Tireless' },
};
const KEYS: StatKey[] = ['lateNight', 'headliners', 'frontRow', 'distance'];
/** By rank: the animal comes from the first stat, the adjective from the second. */
const REROLL = [[0, 1], [1, 0], [0, 2], [2, 1], [1, 3], [3, 0]];
/** 02:00 to 06:00, in minutes since midnight. */
const LATE = { from: 120, to: 360 };
/** A longer gap is not one walk. */
const MAX_WALK = 90 * MINUTE;
const MIN_FRONT_CLIPS = 2;
/** Without percentiles, a walk this long fills the bar, so that it can be ranked against the shares. */
const FULL_DISTANCE_KM = 10;
const TIERS: [number, Tier][] = [[99.5, 'Mythic'], [97, 'Legendary'], [93, 'Diamond'], [85, 'Platinum'], [65, 'Gold'], [40, 'Silver'], [0, 'Bronze']];

/** The stage whose sets count as headliners: the program has no such flag. */
export function mainStageName(stages: Stage[]): string | null {
  const music = stages.filter((s) => s.type === 'STAGE').sort((a, b) => b.radiusMeters - a.radiusMeters);
  return (music.find((s) => /\bmain\b/i.test(s.name)) ?? music[0])?.name ?? null;
}

/** Ray casting over [lat, lng] corners. */
export function inPolygon(lat: number, lng: number, corners: [number, number][]): boolean {
  let inside = false;
  corners.forEach(([aLat, aLng], i) => {
    const [bLat, bLng] = corners[(i || corners.length) - 1];
    if (aLng > lng !== bLng > lng && lat < ((bLat - aLat) * (lng - aLng)) / (bLng - aLng) + aLat) inside = !inside;
  });
  return inside;
}

type Located = Placed & { lat: number; lng: number };

/** Shares as 0–1, distance in km. A stat that can't be measured is missing. */
export function rawStats(placed: Placed[], stages: Stage[], lineup: Slot[], nightOf: (slot: Slot) => number,
  fronts: Record<string, [number, number][]>): Partial<Record<StatKey, number>> {
  if (!placed.length) return {};
  const raw: Partial<Record<StatKey, number>> = {};
  raw.lateNight = placed.filter(({ at }) => clockMinutes(at) >= LATE.from && clockMinutes(at) < LATE.to).length / placed.length;

  const main = mainStageName(stages);
  const nights = new Set(placed.map((p) => p.night));
  const headliners = lineup.filter((s) => s.stage === main && nights.has(nightOf(s)));
  if (headliners.length) {
    raw.headliners = headliners.filter((s) => placed.some((p) => p.set?.id === s.id)).length / headliners.length;
  }

  const gps = placed.filter((p): p is Located => p.lat != null && p.lng != null);
  const atSets = gps.filter((p) => p.set && fronts[p.set.stage]);
  if (atSets.length >= MIN_FRONT_CLIPS) {
    raw.frontRow = atSets.filter((p) => p.set && inPolygon(p.lat, p.lng, fronts[p.set.stage])).length / atSets.length;
  }

  const walks = gps.slice(1).map((to, i) => ({ from: gps[i], to })).filter(({ from, to }) => to.at - from.at < MAX_WALK);
  if (walks.length) raw.distance = walks.reduce((sum, { from, to }) => sum + distanceMeters(from.lat, from.lng, to.lat, to.lng), 0) / 1000;
  return raw;
}

export function rankOf(percentiles: number[]): Rank {
  const mean = percentiles.reduce((sum, p) => sum + p, 0) / percentiles.length;
  return { tier: TIERS.find(([from]) => mean >= from)?.[1] ?? 'Bronze', topPercent: Math.max(1, Math.ceil(100 - mean)) };
}

/** Every name the reroll goes through. stats: strongest first. */
export function nicknames(stats: Stat[], tier?: Tier): Nickname[] {
  return REROLL.filter(([a, b]) => stats[a] && stats[b]).map(([a, b]) => {
    const { animal } = STATS[stats[a].key];
    return { name: `${tier === 'Mythic' ? 'Mythical' : STATS[stats[b].key].adjective} ${animal}`, animal, from: [stats[a], stats[b]] };
  });
}

function toStat(key: AnyStatKey, raw: number, percentile?: number): Stat {
  const { label } = STATS[key];
  if (percentile !== undefined) return { key, label, value: percentile, text: String(Math.round(percentile)) };
  if (key !== 'distance') return { key, label, value: Math.round(raw * 100), text: `${Math.round(raw * 100)}%` };
  const text = raw < 1 ? `${Math.round(raw * 1000)} m` : `${raw.toFixed(1)} km`;
  return { key, label, value: Math.min(100, (raw / FULL_DISTANCE_KM) * 100), text };
}

/** spare: shares as 0–1, used only when fewer than two of the others have anything to tell. */
export function festivalId(raw: Partial<Record<StatKey, number>>, percentiles: Aggregates['percentiles'] = {},
  spare: Partial<Record<'loyalty' | 'allDays', number>> = {}): RecapData['festivalId'] {
  const measured = KEYS.filter((key) => raw[key] !== undefined);
  const ranked = measured.flatMap((key) => percentiles[key] ?? []);
  // All of them or none: a percentile next to a plain share can't be compared
  const complete = ranked.length === measured.length;
  const stats = measured.map((key) => toStat(key, raw[key] ?? 0, complete ? percentiles[key] : undefined)).sort((a, b) => b.value - a.value);
  // "0 m walked" is nothing to show. The name is made from two stats
  const telling = stats.filter((s) => s.value >= 1);
  if (telling.length < 2) {
    const plain = measured.map((key) => toStat(key, raw[key] ?? 0));
    const more = (['loyalty', 'allDays'] as const).flatMap((key) => (spare[key] === undefined ? [] : [toStat(key, spare[key])]));
    const all = [...plain, ...more].filter((s) => s.value >= 1).sort((a, b) => b.value - a.value);
    return all.length < 2 ? undefined : { stats: all, nicknames: nicknames(all) };
  }
  const rank = complete ? rankOf(ranked) : undefined;
  return { stats: telling, nicknames: nicknames(telling, rank?.tier), rank };
}

/** The card on screen: in the story, on its share card and in My Profile. index: how many times the nickname was rerolled. */
export function cardOf(id: NonNullable<RecapData['festivalId']>, index: number, raw: RecapData['rawStats']): FestivalCard {
  const nickname = index % id.nicknames.length;
  const { name, animal, from } = id.nicknames[nickname];
  return { name, animal, from: from.map((s) => `${s.label} ${s.text}`).join(' + '), stats: id.stats, rank: id.rank ?? null, nickname, raw: raw ?? null };
}
