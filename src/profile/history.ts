// The fan's own recaps, kept on this device per local profile: only what the profile page shows.
// Never photos, positions, file names or anything read from a photo (not even firstPhotoAt and lastPhotoAt).
import type { Persona, Recap } from '../types';
import { read, write } from './localStore';

/** startsAt is when the set started, from the festival program. */
export type ConcertSnapshot = { artist: string; stage: string; startsAt: string; minutes: number };
export type RecapSnapshot = {
  recapId: string;
  /** When the Persona card was earned: the recap's createdAt. */
  earnedAt: string;
  year: number;
  festival: string;
  persona: Persona;
  concerts: ConcertSnapshot[];
};

const storageKey = (profile: string) => `profile:history:${profile}`;

function snapshot({ id, createdAt, festival, persona, concerts }: Recap): RecapSnapshot {
  return {
    recapId: id,
    earnedAt: createdAt,
    year: festival.year,
    festival: festival.name,
    persona: { key: persona.key, name: persona.name, line: persona.line },
    concerts: concerts.map(({ slot, minutes }) => ({ artist: slot.artist, stage: slot.stage, startsAt: slot.startsAt, minutes })),
  };
}

function isSnapshot(value: unknown): value is RecapSnapshot {
  const s = value as Partial<RecapSnapshot> | null;
  return typeof s?.recapId === 'string' && typeof s.earnedAt === 'string' && typeof s.year === 'number'
    && typeof s.persona?.key === 'string' && Array.isArray(s.concerts);
}

/** Oldest first. Empty when nothing was saved, or when what was saved can't be read. */
export function loadHistory(profile: string): RecapSnapshot[] {
  try {
    const saved: unknown = JSON.parse(read(storageKey(profile)) ?? '[]');
    return Array.isArray(saved) ? saved.filter(isSnapshot).sort((a, b) => a.earnedAt.localeCompare(b.earnedAt)) : [];
  } catch {
    return [];
  }
}

export function hasRecap(profile: string, recapId: string): boolean {
  return loadHistory(profile).some((r) => r.recapId === recapId);
}

/** Once per recap, as it is now: an answer can still change it. Only for the fan's own: never the demo or a friend's. */
export function recordRecap(profile: string, recap: Recap): void {
  const others = loadHistory(profile).filter((r) => r.recapId !== recap.id);
  write(storageKey(profile), JSON.stringify([...others, snapshot(recap)]));
}
