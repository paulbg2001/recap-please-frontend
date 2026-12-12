// Next year, as the end of the recap tells it. The organizer sets it in /admin/recap; until it loads, what it always said.
import type { RecapSettings } from '../types';

export const NEXT_YEAR: RecapSettings = {
  nextGatesOpenAt: '2027-07-07T16:00:00',
  nextDates: '7–11 July 2027',
  location: 'Costinești',
  ticketsUrl: null,
  ticketsOnSaleAt: null,
  priorityAccess: false,
};

const ZONE = 'Europe/Bucharest';

/** "2027-07-07T16:00:00" on the festival's clock → the instant, wherever the phone is. */
export function festivalInstant(local: string): number {
  const asUtc = Date.parse(`${local.slice(0, 19)}Z`);
  // The zone's offset at that moment ("GMT+03:00"), so summer and winter time both work
  const name = new Intl.DateTimeFormat('en-US', { timeZone: ZONE, timeZoneName: 'longOffset' })
    .formatToParts(new Date(asUtc)).find((p) => p.type === 'timeZoneName')?.value ?? 'GMT';
  const m = /GMT([+-])(\d{2}):(\d{2})/.exec(name);
  const offset = m ? (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) : 0;
  return asUtc - offset * 60_000;
}

/** "2027-07-07T16:00:00" → 2027. */
export function yearOf(local: string | null): number | null {
  const year = local ? Number(local.slice(0, 4)) : NaN;
  return Number.isFinite(year) ? year : null;
}
