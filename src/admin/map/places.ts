// Small pure helpers for the map editor's places.
import type { PlaceInput } from '../../api';
import type { Stage, StageType } from '../../types';

export const TYPE_LABEL: Record<StageType, string> = { STAGE: 'Stage', ACTIVITY: 'Activation', SPONSOR_ZONE: 'Sponsor zone' };
export const TYPE_ORDER: StageType[] = ['STAGE', 'ACTIVITY', 'SPONSOR_ZONE'];
/** Same limits as the backend (M1). */
export const MIN_RADIUS = 10;
export const MAX_RADIUS = 300;
/** The front row of a stage (Festival ID, slide 13): a polygon of 3–12 corners, near its stage. Same limits as the backend. */
export const MIN_CORNERS = 3;
export const MAX_CORNERS = 12;
/** Degrees: about 500 m. A corner farther away is a mistake. */
const MAX_FRONT_OFFSET = 0.0065;

type Corners = [number, number][];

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
    // Only stages have one. null keeps the saved one, [] removes it
    front: place.type === 'STAGE' && place.front ? place.front.map(([lat, lng]): [number, number] => [lat, lng]) : null,
  };
}

/** True when the form differs from the saved place. */
export function changed(saved: Stage | PlaceInput | null, draft: PlaceInput): boolean {
  if (!saved) return true;
  // No area and an emptied one are the same
  const plain = (p: Stage | PlaceInput) => {
    const input = toInput(p);
    return JSON.stringify({ ...input, front: input.front?.length ? input.front : null });
  };
  return plain(saved) !== plain(draft);
}

/** What's wrong with the form before it goes to the server, or null. */
export function problem(draft: PlaceInput): string | null {
  if (!draft.name.trim()) return 'Give it a name.';
  if (draft.radiusMeters < MIN_RADIUS || draft.radiusMeters > MAX_RADIUS) return `The radius goes from ${MIN_RADIUS} to ${MAX_RADIUS} m.`;
  if (draft.tokens != null && (draft.tokens < 0 || draft.tokens > 1000)) return 'Tokens go from 0 to 1000.';
  if (!!draft.opensAt !== !!draft.closesAt) return 'Give both opening and closing hours, or neither.';
  if (draft.opensAt && draft.opensAt === draft.closesAt) return "Opening and closing hours can't be the same.";
  if (draft.type === 'STAGE' && draft.front?.length) {
    if (draft.front.length < MIN_CORNERS) return `The front row needs at least ${MIN_CORNERS} corners.`;
    if (draft.front.length > MAX_CORNERS) return `The front row has at most ${MAX_CORNERS} corners.`;
    const near = (lat: number, lng: number) => Math.abs(lat - draft.lat) <= MAX_FRONT_OFFSET && Math.abs(lng - draft.lng) <= MAX_FRONT_OFFSET;
    if (!draft.front.every(([lat, lng]) => near(lat, lng))) return 'The front row is too far from its stage.';
  }
  return null;
}

/** The front row goes along when its stage is dragged. */
export function moveFront(front: Corners | null | undefined, byLat: number, byLng: number): Corners | null {
  return front ? front.map(([lat, lng]) => [lat + byLat, lng + byLng]) : null;
}

/** A new place where the organizer clicked, ready for its form. */
export function newPlace(lat: number, lng: number): PlaceInput {
  return { name: '', type: 'ACTIVITY', lat, lng, radiusMeters: 30, sponsor: null, description: null, tokens: 30,
    opensAt: null, closesAt: null, active: true };
}
