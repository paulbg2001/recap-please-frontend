import type { Concert, Recap, Shot, Slot } from './types';

// The recap from reference/prototype.html: 31 hours, 14 sets, Main Stage, last one out at 05:12 (night 3),
// The Night Owl, quiz Playboi Carti 2h 40m, crowd 14 vs 9 at 82%. Every screen is built on this first.
// Totals are computed from the concerts below, so they always add up.

/** Adds minutes to a festival-local time ("2026-07-08T23:05:00"), keeping it without a time zone. */
function plus(at: string, minutes: number): string {
  const d = new Date(at);
  d.setMinutes(d.getMinutes() + minutes);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
}

function concert(id: number, artist: string, stage: string, startsAt: string, endsAt: string,
  photos: number, firstPhotoAt: string, minutes: number): Concert {
  const slot: Slot = { id, artist, stage, startsAt, endsAt, spotifyArtistId: null };
  return { slot, photos, minutes, firstPhotoAt, lastPhotoAt: plus(firstPhotoAt, minutes) };
}

const CONCERTS: Concert[] = [
  // Night 1
  concert(1, 'Tyla', 'Beach Stage', '2026-07-08T20:30:00', '2026-07-08T23:15:00', 2, '2026-07-08T20:35:00', 155),
  concert(2, 'Playboi Carti', 'Main Stage', '2026-07-08T23:00:00', '2026-07-09T00:45:00', 8, '2026-07-08T23:05:00', 90),
  concert(3, 'JELEEL!', 'Beach Stage', '2026-07-09T00:30:00', '2026-07-09T03:00:00', 2, '2026-07-09T00:50:00', 120),
  // Night 2
  concert(4, 'Future', 'Main Stage', '2026-07-09T21:00:00', '2026-07-09T23:45:00', 2, '2026-07-09T21:10:00', 150),
  concert(5, 'Yeat', 'Main Stage', '2026-07-10T00:00:00', '2026-07-10T02:40:00', 2, '2026-07-10T00:05:00', 145),
  concert(6, 'Ski Mask', 'Club Stage', '2026-07-10T02:45:00', '2026-07-10T05:00:00', 2, '2026-07-10T02:50:00', 125),
  // Night 3
  concert(7, 'Don Toliver', 'Club Stage', '2026-07-10T20:00:00', '2026-07-10T22:45:00', 2, '2026-07-10T20:10:00', 150),
  concert(8, 'Playboi Carti', 'Main Stage', '2026-07-10T23:00:00', '2026-07-11T00:30:00', 2, '2026-07-10T23:10:00', 70),
  concert(9, 'Rich Amiri', 'Beach Stage', '2026-07-11T00:30:00', '2026-07-11T02:45:00', 2, '2026-07-11T00:35:00', 120),
  concert(10, 'Dawn Patrol', 'Club Stage', '2026-07-11T02:45:00', '2026-07-11T05:30:00', 2, '2026-07-11T02:42:00', 150),
  // Night 4
  concert(11, 'Quavo', 'Main Stage', '2026-07-11T21:00:00', '2026-07-11T23:30:00', 2, '2026-07-11T21:05:00', 140),
  concert(12, 'Sheck Wes', 'Main Stage', '2026-07-11T23:45:00', '2026-07-12T02:15:00', 2, '2026-07-11T23:50:00', 135),
  // Night 5
  concert(13, 'Golden Hour', 'Beach Stage', '2026-07-12T19:30:00', '2026-07-12T22:15:00', 2, '2026-07-12T19:40:00', 155),
  concert(14, 'Last Call', 'Club Stage', '2026-07-12T23:00:00', '2026-07-13T01:45:00', 2, '2026-07-12T23:05:00', 155),
];

const MINUTES_BY_STAGE = CONCERTS.reduce<Record<string, number>>((acc, c) => {
  acc[c.slot.stage] = (acc[c.slot.stage] ?? 0) + c.minutes;
  return acc;
}, {});

export const mockRecap: Recap = {
  id: 'demo0001',
  createdAt: '2026-07-13T11:20:00',
  festival: { name: 'Beach, Please!', year: 2026, nights: 5 },
  night: null,
  photoCount: CONCERTS.reduce((sum, c) => sum + c.photos, 0) + 2,   // 2 photos didn't match any set
  concerts: CONCERTS,
  totalMinutes: CONCERTS.reduce((sum, c) => sum + c.minutes, 0),   // 1860 = 31 hours
  favoriteStage: 'Main Stage',
  minutesByStage: MINUTES_BY_STAGE,
  latestPhoto: { at: '2026-07-11T05:12:00', night: 3, artist: 'Dawn Patrol', stage: 'Club Stage' },
  peak: { at: '2026-07-09T00:12:00', photos: 6, artist: 'Playboi Carti', stage: 'Main Stage' },
  persona: {
    key: 'NIGHT_OWL',
    name: 'The Night Owl',
    line: '73% of your photos were taken after midnight. Daylight is a rumor to you.',
  },
  quiz: { answer: 'Playboi Carti', minutes: 160, nights: 2, options: ['Future', 'Playboi Carti', 'Don Toliver'] },
  crowd: { yourSets: 14, averageSets: 9, percentile: 82 },
  presale: null,
  points: null,
};

/** No photos in the demo: screens fall back to the gradients from the prototype. */
export const mockShots: Shot[] = [];
