// /admin?sample: a believable dashboard without the backend, for screenshots and the pitch until A4 lands.
// Shaped exactly like the stats API, and labelled "Sample data" on screen.
import type { ConcertStat, Heatmap, Reach } from '../types';

const SETS: [string, string, string, number | null, number | null][] = [
  ['Playboi Carti', 'Main Stage', '2026-07-08T23:00:00', 8912, 92],
  ['Future', 'Main Stage', '2026-07-09T21:00:00', 8410, 81],
  ['Sheck Wes', 'Main Stage', '2026-07-11T23:45:00', 7980, 78],
  ['Yeat', 'Main Stage', '2026-07-10T00:00:00', 6120, 58],
  ['Playboi Carti', 'Main Stage', '2026-07-10T23:00:00', 5890, 71],
  ['Don Toliver', 'Club Stage', '2026-07-10T20:00:00', 4210, 64],
  ['Tyla', 'Beach Stage', '2026-07-08T20:30:00', 3870, 47],
  ['Quavo', 'Main Stage', '2026-07-11T21:00:00', 3640, 52],
  ['Ski Mask', 'Club Stage', '2026-07-10T02:45:00', 2310, 39],
  ['JELEEL!', 'Beach Stage', '2026-07-09T00:30:00', 1990, 35],
  ['Rich Amiri', 'Beach Stage', '2026-07-11T00:30:00', 1480, 31],
  ['Golden Hour', 'Beach Stage', '2026-07-12T19:30:00', 960, 44],
  ['Dawn Patrol', 'Club Stage', '2026-07-11T02:45:00', 410, 52],
  ['Last Call', 'Club Stage', '2026-07-12T23:00:00', null, null],
];

export const SAMPLE_CONCERTS: ConcertStat[] = SETS.map(([artist, stage, startsAt, fans, avgMinutes], i) => ({
  slot: { id: i + 1, artist, stage, startsAt, endsAt: startsAt },
  fans,
  avgMinutes,
  rating: null,
  ratings: 0,
}));

const STAGES = ['Main Stage', 'Beach Stage', 'Club Stage'];
/** One night, 18:00 → 05:30, every 30 minutes, dated like the API's. */
const TIMES = Array.from({ length: 24 }, (_, i) => {
  const minutes = 18 * 60 + i * 30;
  const h = Math.floor(minutes / 60) % 24;
  return `2026-07-${minutes < 24 * 60 ? '08' : '09'}T${String(h).padStart(2, '0')}:${minutes % 60 === 0 ? '00' : '30'}:00`;
});

// Each stage peaks at its own hour: main around midnight, beach at sunset, club late
const PEAK = [11, 5, 16];
const WIDTH = [4.5, 4, 3.5];
const SIZE = [1840, 920, 760];

export const SAMPLE_HEATMAP: Heatmap = {
  stages: STAGES,
  times: TIMES,
  values: STAGES.map((_, s) => TIMES.map((__, t) => {
    const v = Math.round(SIZE[s] * Math.exp(-(((t - PEAK[s]) / WIDTH[s]) ** 2)));
    return v < 10 ? null : v;   // under the privacy threshold
  })),
};

export const SAMPLE_REACH: Reach = {
  recaps: 12480,
  shares: 7912,
  linkVisits: 21340,
  ticketClicks: 3120,
  estimatedViews: 1_920_000,
  presaleShown: 5880,
  presaleUsed: 1204,
  aftermovieOptIns: 2310,
};
