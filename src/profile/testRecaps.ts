// Recaps for the tests of this folder.
import { mockRecap } from '../mockRecap';
import type { PersonaKey, Recap } from '../types';

const NAMES: Record<PersonaKey, string> = {
  NIGHT_OWL: 'The Night Owl', STAGE_HOPPER: 'The Stage Hopper', STAGE_LOYALIST: 'Main Stage Loyalist',
  FRONT_ROW: 'The Front Row', EXPLORER: 'The Explorer',
};

/** sets: [artist, when it started, minutes]. The year is the one it was made in. */
export function recapOf(id: string, createdAt: string, persona: PersonaKey, sets: [string, string, number][]): Recap {
  return {
    ...mockRecap,
    id,
    createdAt,
    festival: { ...mockRecap.festival, year: Number(createdAt.slice(0, 4)) },
    persona: { key: persona, name: NAMES[persona], line: 'A line.' },
    concerts: sets.map(([artist, startsAt, minutes], i) => ({
      slot: { id: i + 1, artist, stage: 'Main Stage', startsAt, endsAt: startsAt, spotifyArtistId: 'spotify' },
      photos: 2, minutes, firstPhotoAt: startsAt.replace(':00:00', ':07:31'), lastPhotoAt: startsAt.replace(':00:00', ':41:09'),
    })),
  };
}
