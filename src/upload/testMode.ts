// Test mode: any photos make a recap, even without a capture time or GPS, or taken far from the festival.
// Each photo gets the time and the stage of a real set from the program, so matching and the recap run unchanged.
// On with ?test (or ?test=on), off with ?test=off; it lasts for this tab only, so the plain address stays the real thing.
import type { PhotoPoint, Shot, Slot, Stage } from '../types';

const KEY = 'recap.testMode';

/** Reads ?test once per page load and remembers it for this tab. */
export function testMode(search = location.search): boolean {
  const asked = new URLSearchParams(search).get('test');
  try {
    if (asked === 'off' || asked === 'false') sessionStorage.removeItem(KEY);
    else if (asked !== null) sessionStorage.setItem(KEY, 'on');
    return sessionStorage.getItem(KEY) === 'on';
  } catch {
    return asked !== null && asked !== 'off' && asked !== 'false';
  }
}

/** How many sets the photos are spread over: about three photos a set, between 1 and 8. */
export function setsFor(photos: number, available: number): number {
  return Math.max(1, Math.min(available, 8, Math.ceil(photos / 3)));
}

const pad = (n: number) => String(n).padStart(2, '0');
/** "2026-07-08T21:30:00", the festival's own clock, like the program. */
function localIso(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:00`;
}
const msOf = (iso: string) => Date.parse(`${iso.slice(0, 19)}Z`);

/**
 * Places the photos on sets spread over the whole program, in the order they were taken; photos without a time come
 * last, in the order picked. Inside a set they are spaced evenly; the GPS is the stage's, so no photo needs a question.
 */
export function stagePhotos(points: PhotoPoint[], lineup: Slot[], stages: Stage[]): PhotoPoint[] {
  const slots = [...lineup].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  if (!points.length || !slots.length) return points;
  const where = new Map(stages.map((s) => [s.name, s]));
  const k = setsFor(points.length, slots.length);
  const chosen = Array.from({ length: k }, (_, i) => slots[k === 1 ? Math.floor(slots.length / 2) : Math.round((i * (slots.length - 1)) / (k - 1))]);

  const timed = points.filter((p) => p.takenAt).sort((a, b) => a.takenAt!.localeCompare(b.takenAt!));
  const order = [...timed, ...points.filter((p) => !p.takenAt)].map((p) => ({ p }));
  const placed = new Map<string, PhotoPoint>();
  order.forEach(({ p }, n) => {
    const set = Math.min(k - 1, Math.floor((n * k) / order.length));
    const first = Math.ceil((set * order.length) / k);
    const inSet = Math.ceil(((set + 1) * order.length) / k) - first;
    const slot = chosen[set];
    const start = msOf(slot.startsAt);
    const length = Math.max(60_000, msOf(slot.endsAt) - start);
    const at = start + Math.round(((n - first + 1) * length) / (inSet + 1));
    const stage = where.get(slot.stage);
    placed.set(p.id, { ...p, takenAt: localIso(at), offset: null, lat: stage?.lat ?? null, lng: stage?.lng ?? null });
  });
  return points.map((p) => placed.get(p.id) ?? p);
}

/** The time printed on each photo follows its new time. */
export function retimeShots(shots: Shot[], points: PhotoPoint[]): Shot[] {
  const time = new Map(points.map((p) => [p.id, p.takenAt ? p.takenAt.slice(11, 16) : null]));
  return shots.map((s) => (time.has(s.id) ? { ...s, time: time.get(s.id) ?? null } : s));
}
