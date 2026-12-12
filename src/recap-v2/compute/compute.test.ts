import { describe, expect, it } from 'vitest';
import { mockRecap } from '../../mockRecap';
import type { Slot } from '../../types';
import { DEMO_INPUT, DEMO_LINEUP, DEMO_STAGES } from '../data/demo';
import { planOf, planSpot } from '../data/mapPlan';
import type { Item, RecapInput, Stat } from '../types';
import { festivalId, inPolygon, nicknames, rankOf, rawStats } from './festivalId';
import { zoneMinutes } from './hours';
import { computeRecap } from './index';
import { mainCharacter } from './mainCharacter';
import { dotAt, nightRewind, rewindClock } from './nightRewind';
import { findPeak, guessSong } from './peak';
import { placeAll, unplacedClip } from './placement';
import { rememberThis } from './remember';
import { swipeCandidates } from './swipe';
import { dayOf, ms } from './time';

const FIRST_DAY = dayOf(ms('2026-07-08T20:00:00'));
const GPS = {
  main: { lat: 43.96402, lng: 28.64134 },
  beach: { lat: 43.96343, lng: 28.64338 },
  club: { lat: 43.96291, lng: 28.64455 },
  away: { lat: 43.9700, lng: 28.6600 },
};
let n = 0;
const clip = (t: string, at?: keyof typeof GPS, more: Partial<Item> = {}): Item => ({ id: `c${n++}`, kind: 'photo', t, picked: true, ...(at && GPS[at]), ...more });
const place = (items: Item[], choices: Record<string, number> = {}, lineup: Slot[] = DEMO_LINEUP) =>
  placeAll(items, DEMO_STAGES, lineup, choices, FIRST_DAY, 5);
const input = (items: Item[], more: Partial<RecapInput> = {}): RecapInput =>
  ({ recap: mockRecap, items, stages: DEMO_STAGES, lineup: DEMO_LINEUP, ...more });

describe('placement (rules 1, 2)', () => {
  it('uses the stage circle, and the time without GPS', () => {
    const [main, beach, away, timeOnly] = place([
      clip('2026-07-08T23:10:00', 'main'), clip('2026-07-08T23:11:00', 'beach'), clip('2026-07-08T23:12:00', 'away'), clip('2026-07-09T01:30:00'),
    ]);
    expect([main.set?.artist, beach.set?.artist, timeOnly.set?.artist]).toEqual(['Playboi Carti', 'Tyla', 'JELEEL!']);
    expect([away.zone, away.set]).toEqual(['walk', null]);
  });

  it('keeps a clip at 00:30 in the night before, and drops what is not from the festival', () => {
    const placed = place([clip('2026-07-09T00:30:00', 'main'), clip('2026-07-08T11:00:00', 'main'), clip('2026-08-01T22:00:00', 'main')]);
    expect(placed.map((p) => p.night)).toEqual([1]);
  });

  it('asks about a clip two stages could claim, until the fan answers', () => {
    const unknown = clip('2026-07-08T23:05:00');
    expect(unplacedClip(place([unknown]))?.candidates.map((s) => s.artist).sort()).toEqual(['Playboi Carti', 'Tyla']);
    const answered = place([unknown], { [unknown.id]: 2 });
    expect([unplacedClip(answered), answered[0].set?.artist]).toEqual([undefined, 'Playboi Carti']);
  });
});

describe('hours (rule 3)', () => {
  it('adds gaps up to 45 minutes and 10 for a clip on its own', () => {
    const minutes = zoneMinutes(place([
      clip('2026-07-09T21:10:00', 'main'), clip('2026-07-09T21:40:00', 'main'), clip('2026-07-09T23:40:00', 'main'), clip('2026-07-10T03:00:00', 'club'),
    ]));
    expect(Object.fromEntries(minutes)).toEqual({ 'Main Stage': 75, 'Club Stage': 10 });
  });

  it('does not join two nights', () => {
    expect(zoneMinutes(place([clip('2026-07-09T22:00:00', 'main'), clip('2026-07-10T23:30:00', 'main')])).get('Main Stage')).toBe(20);
  });
});

describe('main character (rule 4)', () => {
  const counts = new Map([['Yeat', 5], ['Playboi Carti', 2]]);

  it('compares with the favourite, or with the artist booked for the most sets', () => {
    expect(mainCharacter(counts, DEMO_LINEUP, 'Tyla')).toMatchObject({ favourite: { name: 'Tyla', count: 0 }, favouriteFrom: 'app', mostFilmed: { name: 'Yeat' } });
    expect(mainCharacter(counts, DEMO_LINEUP)).toMatchObject({ favourite: { name: 'Playboi Carti', count: 2 }, favouriteFrom: 'schedule' });
  });

  it('says nothing when nobody stands out', () => {
    expect(mainCharacter(new Map([['Yeat', 2], ['Tyla', 2]]), DEMO_LINEUP)).toBeUndefined();
    expect(mainCharacter(new Map([['Yeat', 2]]), [])).toBeUndefined();
    expect(mainCharacter(new Map(), DEMO_LINEUP)).toBeUndefined();
  });
});

describe('peak and song (rules 5, 6)', () => {
  const burst = (from: string, count: number) => Array.from({ length: count }, (_, i) => clip(`${from}:${String(i * 10).padStart(2, '0')}`, 'main'));

  it('needs three clips in five minutes, and takes the later of two equal peaks', () => {
    expect(findPeak(place(burst('2026-07-09T22:00', 2)))).toBeNull();
    expect(findPeak(place([...burst('2026-07-09T22:00', 3), ...burst('2026-07-10T01:00', 3)]))?.peak)
      .toEqual({ t: '2026-07-10T01:00:00', night: 2, count: 3, stage: 'Main Stage', artist: 'Yeat' });
  });

  it('finds the song at that time, with its neighbours', () => {
    const [set] = DEMO_LINEUP;
    const songs = [['A', '20:30', '20:35'], ['B', '20:35', '20:40'], ['C', '20:40', '20:45']]
      .map(([title, from, to]) => ({ title, startsAt: `2026-07-08T${from}:00`, endsAt: `2026-07-08T${to}:00` }));
    expect(guessSong(set, ms('2026-07-08T20:36:00'), { [set.id]: songs })).toEqual({ title: 'B', artist: 'Tyla', alternatives: ['A', 'C'] });
    expect(guessSong(set, ms('2026-07-08T21:30:00'), { [set.id]: songs })).toBeUndefined();
    expect(guessSong(set, ms('2026-07-08T20:36:00'), {})).toBeUndefined();
  });
});

describe('swipe candidates (rule 7)', () => {
  it('prefers videos at sets and new nights, picked only, at most 12', () => {
    const photo = clip('2026-07-09T22:00:00', 'main');
    const video = clip('2026-07-09T22:10:00', 'main', { kind: 'video', durationSec: 20 });
    const otherNight = clip('2026-07-11T22:00:00', 'main');
    const roll = clip('2026-07-09T22:20:00', 'main', { picked: false });
    expect(swipeCandidates(place([photo, video, otherNight, roll]))).toEqual([video.id, otherNight.id, photo.id]);
    expect(swipeCandidates(place(Array.from({ length: 20 }, () => clip('2026-07-09T22:00:00', 'main'))))).toHaveLength(12);
  });
});

describe('remember this one (rule 9)', () => {
  it('finds the short late visit and ignores signals nobody can know', () => {
    const late = clip('2026-07-10T02:50:00', 'club', { kind: 'video', durationSec: 14 });
    const early = clip('2026-07-09T21:10:00', 'main');
    expect(rememberThis(place([early, late]), 5)).toMatchObject({ clipId: late.id, artist: 'Ski Mask', night: 2, minutes: 10, score: 3 });
    expect(rememberThis(place([early, late]), 5, ['Ski Mask'])?.artist).toBe('Ski Mask');
    expect(rememberThis(place([early]), 5)).toBeUndefined();
  });
});

describe('night rewind (rule 10)', () => {
  const plan = planOf(DEMO_STAGES);
  const rewind = (items: Item[]) => nightRewind(place(items), DEMO_LINEUP, DEMO_STAGES, plan, FIRST_DAY);

  it('needs three points, and merges clips from the same minutes', () => {
    const items = [clip('2026-07-09T21:10:00', 'main'), clip('2026-07-09T21:12:00', 'main'), clip('2026-07-10T02:50:00', 'club')];
    expect(rewind(items)).toBeUndefined();
    const night = rewind([...items, clip('2026-07-09T19:30:00', 'beach')]);
    expect(night?.points.map((p) => [p.tMin, p.zone])).toEqual([[90, 'Beach Stage'], [190, 'Main Stage'], [530, 'Club Stage']]);
    expect(night?.points[1]).toMatchObject({ x: expect.closeTo(150, 0), y: expect.closeTo(31, 0) });
    expect(night?.schedule[0].sets.map((s) => s.artist)).toEqual(['Future', 'Yeat']);
  });

  it('keeps a clip in its stage box, and one from the way between the stages', () => {
    const edge = planSpot(43.96477, 28.64134, 'Main Stage', DEMO_STAGES, plan);
    expect(edge).toEqual({ x: 150, y: expect.closeTo(31 - 34 * .35 * .83, 0) });
    const way = planSpot(43.96372, 28.64236, 'walk', DEMO_STAGES, plan);
    expect(way?.x).toBeGreaterThan(57);
    expect(way?.x).toBeLessThan(160);
    expect(planSpot(43.9, 28.6, 'walk', [], plan)).toBeNull();
  });

  it('moves the dot between two points', () => {
    const points = [{ tMin: 0, x: 0, y: 0 }, { tMin: 10, x: 100, y: 50 }].map((p) => ({ ...p, zone: 'z' }));
    expect(dotAt(points, 5)).toEqual({ x: 50, y: 25, passed: 1 });
    expect(dotAt(points, 99)).toEqual({ x: 100, y: 50, passed: 2 });
    expect([rewindClock(0), rewindClock(432), rewindClock(720)]).toEqual(['18:00', '01:12', '06:00']);
  });
});

describe('festival ID (rules 13–15)', () => {
  const stat = (key: Stat['key'], value: number): Stat => ({ key, label: key, value, text: String(value) });
  const all = [stat('lateNight', 99), stat('headliners', 92), stat('frontRow', 78), stat('distance', 64)];

  it('names the fan after two stats, and the reroll never repeats itself', () => {
    const names = nicknames(all).map((x) => x.name);
    expect(names).toEqual(['Electric Wolf', 'Midnight Lion', 'Fearless Wolf', 'Electric Tiger', 'Wild Lion', 'Midnight Cheetah']);
    expect(nicknames(all, 'Mythic')[0].name).toBe('Mythical Wolf');
    expect(nicknames(all.slice(0, 2))).toHaveLength(2);
  });

  it('ranks by the mean percentile', () => {
    expect([39, 40, 65, 85, 93, 97, 99.5].map((p) => rankOf([p]).tier))
      .toEqual(['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Legendary', 'Mythic']);
    expect(rankOf([99, 92, 78, 64])).toEqual({ tier: 'Gold', topPercent: 17 });
    expect(rankOf([100])).toEqual({ tier: 'Mythic', topPercent: 1 });
  });

  it('has no rank without percentiles for every stat, and no ID from a single stat', () => {
    expect(festivalId({ lateNight: .5, headliners: .25 })).toMatchObject({ rank: undefined, stats: [{ text: '50%' }, { text: '25%' }] });
    expect(festivalId({ lateNight: .5, headliners: .25 }, { lateNight: 90 })).toMatchObject({ rank: undefined, stats: [{ text: '50%' }, { text: '25%' }] });
    expect(festivalId({ lateNight: .5, headliners: 0 })).toBeUndefined();
  });

  it('measures the raw stats', () => {
    const placed = place([clip('2026-07-09T22:00:00', 'main'), clip('2026-07-10T02:30:00', 'main'), clip('2026-07-10T02:50:00', 'club')]);
    const raw = rawStats(placed, DEMO_STAGES, DEMO_LINEUP, (s) => dayOf(ms(s.startsAt)) - FIRST_DAY + 1, {});
    expect(raw.lateNight).toBeCloseTo(2 / 3);
    expect(raw.headliners).toBe(1);   // Future and Yeat, both of night 2
    expect(raw.distance).toBeCloseTo(.26, 1);   // Main → Club only: the gap before it is too long for a walk
    expect(raw.frontRow).toBeUndefined();
  });

  it('tells inside from outside', () => {
    const square: [number, number][] = [[0, 0], [0, 2], [2, 2], [2, 0]];
    expect([inPolygon(1, 1, square), inPolygon(3, 1, square)]).toEqual([true, false]);
  });
});

describe('computeRecap', () => {
  it('fills every track for the demo fan', () => {
    const data = computeRecap(DEMO_INPUT);
    expect(data).toMatchObject({
      topStage: 'Main Stage',
      mainCharacter: { favourite: { name: 'Playboi Carti' }, mostFilmed: { name: 'Yeat' } },
      peak: { night: 1, artist: 'Playboi Carti' },
      songGuess: { title: 'Sky' },
      rememberThis: { artist: 'Ski Mask' },
      nightRewind: { night: 2 },
      mainStage360: { artist: 'Yeat' },
      festivalId: { rank: { tier: 'Legendary', topPercent: 3 } },
      outroNumbers: { days: 5, sets: 14, latestOut: '05:12' },
    });
    expect(data.unplacedClip).toBeDefined();
    expect(data.swipeCandidates.length).toBeGreaterThanOrEqual(4);
  });

  it('shows only what the saved recap holds when there are no clips', () => {
    const data = computeRecap(input([]));
    expect(data).toMatchObject({ hoursAtStages: 31, outroNumbers: { sets: 14, clips: mockRecap.photoCount }, swipeCandidates: [] });
    expect([data.songGuess, data.twin, data.squad, data.rawStats]).toEqual(Array(4).fill(undefined));
    // From the saved sets: the night with the most of them, the shortest visit, and no stat that needs the clips
    expect(data.nightRewind).toMatchObject({ night: 3 });
    expect(data.rememberThis).toMatchObject({ artist: 'Playboi Carti', minutes: 70, items: 2, clipId: undefined });
    expect(data.festivalId?.stats.every((s) => ['headliners', 'loyalty', 'allDays'].includes(s.key))).toBe(true);
    // The backend may assume its crowd, so this number is never passed on
    expect(data.outroNumbers.outRaved).toBeUndefined();
  });

  it('leaves out, for an account, clips without GPS from nights it was not scanned in', () => {
    const items = [clip('2026-07-09T22:00:00', 'main'), clip('2026-07-12T20:00:00')];
    expect(computeRecap(input(items, { scannedNights: [1, 2, 3] })).outroNumbers.clips).toBe(1);
    expect(computeRecap(input(items)).outroNumbers.clips).toBe(2);
  });

  it('needs a twin with at least 70% in common', () => {
    const twin = { anonId: '#1', overlap: .69, sharedSets: 3 };
    expect(computeRecap(input([], { aggregates: { twin } })).twin).toBeUndefined();
  });
});
