// "Try the demo": a made-up fan, run through the same computeRecap() as everyone else. Always shown with a "Demo data" label.
// Also the main fixture of the tests.
import { mockRecap } from '../../mockRecap';
import type { Shot, Stage } from '../../types';
import { iso, MINUTE, ms } from '../compute/time';
import type { Item, RecapInput } from '../types';
import { DEMO_ART } from './demoArt';

const stage = (id: number, name: string, lat: number, lng: number, radiusMeters: number): Stage => ({ id, name, type: 'STAGE', lat, lng, radiusMeters });

/** The seeded program's stages. */
export const DEMO_STAGES = [
  stage(1, 'Main Stage', 43.96402, 28.64134, 100),
  stage(2, 'Beach Stage', 43.96343, 28.64338, 60),
  stage(3, 'Club Stage', 43.96291, 28.64455, 50),
];
export const DEMO_LINEUP = mockRecap.concerts.map((c) => c.slot);

const FORGOTTEN = 'Ski Mask';
const FILMED_MOST = 'Yeat';
const FAVOURITE = 'Playboi Carti';

type Clip = { t: string; at: string; art: keyof typeof DEMO_ART; seconds?: number; gps?: boolean };
/** The fan's picks: the only clips with a picture. */
const PICKED: Clip[] = [
  { t: '2026-07-10T00:40:00', at: 'Main Stage', art: 'stage', seconds: 42 },
  { t: '2026-07-09T00:12:00', at: 'Main Stage', art: 'lasers', seconds: 58 },
  { t: '2026-07-11T05:12:00', at: 'Club Stage', art: 'sunrise', seconds: 19 },
  { t: '2026-07-09T19:30:00', at: 'Beach Stage', art: 'beach', seconds: 27 },
  { t: '2026-07-10T02:50:00', at: 'Club Stage', art: 'club', seconds: 14 },
  { t: '2026-07-11T22:10:00', at: 'Main Stage', art: 'wheel', seconds: 33 },
  { t: '2026-07-08T21:20:00', at: 'Beach Stage', art: 'squad', seconds: 21 },
  { t: '2026-07-12T20:05:00', at: 'Beach Stage', art: 'beach' },
  { t: '2026-07-08T23:05:00', at: 'Main Stage', art: 'lasers', seconds: 12, gps: false },
];

/** Near the stage, but never twice on the same spot. */
function near(name: string, i: number): { lat: number; lng: number } {
  const { lat, lng } = DEMO_STAGES.find((s) => s.name === name) ?? DEMO_STAGES[0];
  return { lat: lat + ((i * 7) % 11 - 5) * .00006, lng: lng + ((i * 5) % 9 - 4) * .00008 };
}

function demoItems(): Item[] {
  const items: Item[] = PICKED.map(({ t, at, seconds, gps = true }, i) => ({
    id: `demo${i}`, kind: seconds ? 'video' : 'photo', t, picked: true, ...(seconds && { durationSec: seconds }), ...(gps && near(at, i)),
  }));
  // The rest of the camera roll: time and place only
  const add = (at: number, stageName: string) => {
    items.push({ id: `roll${items.length}`, kind: 'photo', t: iso(at), picked: false, ...near(stageName, items.length) });
  };
  for (const { slot, firstPhotoAt, minutes } of mockRecap.concerts) {
    if (slot.artist === FORGOTTEN) continue;
    const every = slot.artist === FILMED_MOST ? 8 : 40;
    for (let m = 0; m < minutes; m += every) add(ms(firstPhotoAt) + m * MINUTE, slot.stage);
  }
  // The peak: one more every 40 seconds, night 1 at 00:12
  for (let i = 1; i <= 6; i++) add(ms('2026-07-09T00:12:00') + i * 40_000, 'Main Stage');
  return items;
}

export const DEMO_INPUT: RecapInput = {
  recap: mockRecap,
  items: demoItems(),
  stages: DEMO_STAGES,
  lineup: DEMO_LINEUP,
  favourites: [FAVOURITE],
  setlists: {
    2: [
      { title: 'Stop Breathing', startsAt: '2026-07-09T00:06:00', endsAt: '2026-07-09T00:11:00' },
      { title: 'Sky', startsAt: '2026-07-09T00:11:00', endsAt: '2026-07-09T00:17:00' },
      { title: 'Magnolia', startsAt: '2026-07-09T00:17:00', endsAt: '2026-07-09T00:21:00' },
    ],
  },
  fronts: { 'Main Stage': [[43.96402, 28.64034], [43.96402, 28.64234], [43.96512, 28.64234], [43.96512, 28.64034]] },
  aggregates: {
    percentiles: { lateNight: 99, headliners: 98, frontRow: 97, distance: 96 },
    outRaved: 82,
    twin: { anonId: '#48201', overlap: .92, sharedSets: 11 },
    squad: [
      { name: 'Andrei', setsTogether: 4, closestMeters: 30, note: 'Future' },
      { name: 'Mara', setsTogether: 2 },
      { name: 'Vlad', setsTogether: 1 },
    ],
    voteOptions: [
      { name: 'Travis Scott', percent: 41 }, { name: 'Central Cee', percent: 23 },
      { name: 'Destroy Lonely', percent: 19 }, { name: 'Nettspend', percent: 17 },
    ],
  },
};

export const DEMO_SHOTS: Shot[] = PICKED.map(({ t, art, seconds }, i) => ({
  id: `demo${i}`, url: DEMO_ART[art], bigUrl: DEMO_ART[art], rotate: 0, time: t.slice(11, 16), video: !!seconds, durationSeconds: seconds ?? null,
}));
