// The calibration wizard's rules: how many points, and how far off is still fine.

export type DraftPoint = { x: number; y: number; text: string };

/** The wizard needs at least this many; 6, spread to the corners and the middle, is better. */
export const MIN_POINTS = 4;
export const MAX_POINTS = 8;
export const GOOD_METERS = 15;
export const OK_METERS = 40;

export const tone = (meters: number): 'good' | 'ok' | 'bad' => (meters < GOOD_METERS ? 'good' : meters < OK_METERS ? 'ok' : 'bad');
