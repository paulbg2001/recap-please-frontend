// Small pure helpers for the map editor's places.
import type { PlaceInput } from '../../api';
import type { Stage, StageType } from '../../types';

export const TYPE_LABEL: Record<StageType, string> = { STAGE: 'Stage', ACTIVITY: 'Activation', SPONSOR_ZONE: 'Sponsor zone' };
export const TYPE_ORDER: StageType[] = ['STAGE', 'ACTIVITY', 'SPONSOR_ZONE'];
/** Same limits as the backend (M1). */
export const MIN_RADIUS = 10;
export const MAX_RADIUS = 300;

/** What the editor sends: the place without its id, empty texts as null. */
export function toInput(place: Stage | PlaceInput): PlaceInput {
  const blank = (s: string | null | undefined) => (s && s.trim() ? s.trim() : null);
  return {
    name: place.name.trim(),
    type: place.type,
    lat: place.lat,
    lng: place.lng,
    radiusMeters: Math.round(place.radiusMeters),
    sponsor: blank(place.sponsor),
    description: blank(place.description),
    tokens: place.type === 'STAGE' ? null : place.tokens ?? null,
    opensAt: blank(place.opensAt),
    closesAt: blank(place.closesAt),
    active: place.active !== false,
  };
}

/** True when the form differs from the saved place. */
export function changed(saved: Stage | PlaceInput | null, draft: PlaceInput): boolean {
  if (!saved) return true;
  return JSON.stringify(toInput(saved)) !== JSON.stringify(toInput(draft));
}

/** What's wrong with the form before it goes to the server, or null. */
export function problem(draft: PlaceInput): string | null {
  if (!draft.name.trim()) return 'Give it a name.';
  if (draft.radiusMeters < MIN_RADIUS || draft.radiusMeters > MAX_RADIUS) return `The radius goes from ${MIN_RADIUS} to ${MAX_RADIUS} m.`;
  if (draft.tokens != null && (draft.tokens < 0 || draft.tokens > 1000)) return 'Tokens go from 0 to 1000.';
  if (!!draft.opensAt !== !!draft.closesAt) return 'Give both opening and closing hours, or neither.';
  if (draft.opensAt && draft.opensAt === draft.closesAt) return "Opening and closing hours can't be the same.";
  return null;
}

/** A new place where the organizer clicked, ready for its form. */
export function newPlace(lat: number, lng: number): PlaceInput {
  return { name: '', type: 'ACTIVITY', lat, lng, radiusMeters: 30, sponsor: null, description: null, tokens: 30,
    opensAt: null, closesAt: null, active: true };
}
