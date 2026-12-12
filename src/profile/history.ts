// The fan's own recaps, per local profile: only what the profile page shows. An account's recaps live on the backend and
// this is the copy on this device, there at once and offline too; for a guest it is all there is.
// Never photos, positions, file names or anything read from a photo (not even firstPhotoAt and lastPhotoAt).
import { getMyRecaps } from '../api';
import type { Recap, RecapSnapshot } from '../types';
import { read, write } from './localStore';

const storageKey = (profile: string) => `profile:history:${profile}`;
const listeners = new Set<() => void>();

/** Called after every save in this tab. Returns how to stop. */
export function onHistoryChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** The saved text: another one means another history. */
export const savedHistory = (profile: string) => read(storageKey(profile));

function save(profile: string, history: RecapSnapshot[]): void {
  write(storageKey(profile), JSON.stringify(history));
  listeners.forEach((listener) => listener());
}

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
    const saved: unknown = JSON.parse(savedHistory(profile) ?? '[]');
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
  save(profile, [...others, snapshot(recap)]);
}

/**
 * Brings the account's recaps from the backend, where those made on other devices are too. Rejects like api.ts does.
 * isCurrent: false once nobody waits for the answer, as another fan may have logged in since.
 */
export async function syncHistory(profile: string, isCurrent: () => boolean): Promise<void> {
  const before = new Map(loadHistory(profile).map((r) => [r.recapId, JSON.stringify(r)]));
  const recaps = new Map((await getMyRecaps()).filter(isSnapshot).map((r) => [r.recapId, r]));
  if (!isCurrent()) return;
  for (const local of loadHistory(profile)) {
    // Saved here while the list was on its way: the list may still have it as it was
    const newer = before.get(local.recapId) !== JSON.stringify(local);
    if (newer || !recaps.has(local.recapId)) recaps.set(local.recapId, local);
  }
  save(profile, [...recaps.values()]);
}
