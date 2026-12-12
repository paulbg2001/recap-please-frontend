// Pure rules of the fan's token screens (M5). The server decides every check-in; these only shape what is shown.
import { distanceMeters } from '../map/mapTransform';
import type { CheckinResult, Stage, Wallet } from '../types';

export type LatLng = { lat: number; lng: number };

/** Places that give tokens to fans. */
export function tokenPlaces(places: Stage[]): Stage[] {
  return places.filter((p) => p.type !== 'STAGE' && p.active !== false && (p.tokens ?? 0) > 0);
}

/** A festival day runs from noon to noon, as on the server. In local time. */
export function festivalDay(at: Date): string {
  const day = new Date(at.getTime() - 12 * 3_600_000);
  return `${day.getFullYear()}-${day.getMonth() + 1}-${day.getDate()}`;
}

export function doneToday(wallet: Wallet | null, placeId: number, now: Date): boolean {
  const today = festivalDay(now);
  return !!wallet?.items.some((i) => i.placeId === placeId && festivalDay(new Date(i.at)) === today);
}

/** No hours = always open; closesAt before opensAt means after midnight. */
export function isOpen({ opensAt, closesAt }: Pick<Stage, 'opensAt' | 'closesAt'>, now: Date): boolean {
  if (!opensAt || !closesAt) return true;
  const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  return opensAt < closesAt ? time >= opensAt && time < closesAt : time >= opensAt || time < closesAt;
}

export const metersTo = (from: LatLng, place: Stage) => distanceMeters(from.lat, from.lng, place.lat, place.lng);

/** Nearest first; without a position, in the server's order. */
export function byDistance(places: Stage[], from: LatLng | null): Stage[] {
  return from ? [...places].sort((a, b) => metersTo(from, a) - metersTo(from, b)) : places;
}

export function distanceLabel(meters: number): string {
  return meters < 1000 ? `${Math.round(meters)} m away` : `${(meters / 1000).toFixed(1)} km away`;
}

/**
 * "About 1 in N": every ticket in the raffle over the fan's. Before entering, the fan's aren't in the total yet.
 * null without tickets.
 */
export function oneIn(mine: number, total: number, entered: boolean): number | null {
  if (mine <= 0) return null;
  const pool = entered ? total : total + mine;
  return Math.max(1, Math.round(pool / mine));
}

/** The server checks again; this only says so before sending. */
export const isEmail = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text.trim());

/** What the fan reads after a check-in. */
export function resultMessage(result: CheckinResult, place: Stage): string {
  switch (result.status) {
    case 'OK':
      return `+${result.tokens} BP tokens`;
    case 'TOO_FAR':
      return `You're ${result.distanceMeters} m from ${place.name}. Get closer and try again.`;
    case 'INACCURATE':
      return 'Your GPS is fuzzy right now. Step outside or turn on precise location.';
    case 'CLOSED':
      return place.opensAt ? `Opens at ${place.opensAt}. Come back tonight.` : 'Closed right now. Come back tonight.';
    case 'ALREADY_TODAY':
      return 'Already got these today. New day, new tokens.';
    case 'NOT_FESTIVAL':
      return 'Tokens are live during the festival, 8–12 July.';
    case 'INACTIVE':
      return "This stop isn't giving tokens right now.";
  }
}
