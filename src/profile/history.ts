// The fan's own recaps, per local profile: only what the profile page shows. An account's recaps live on the backend and
// this is the copy on this device, there at once and offline too; for a guest it is all there is.
// Never photos, positions, file names or anything read from a photo (not even firstPhotoAt and lastPhotoAt).
import { getMyRecaps, saveRecapCard } from '../api';
import { getSession } from '../session';
import type { FestivalCard, Recap, RecapSnapshot } from '../types';
import { read, write } from './localStore';
import { profileId } from './profileId';

/** unsent: the backend doesn't have this card yet. */
export type SavedRecap = RecapSnapshot & { unsent?: true };

const storageKey = (profile: string) => `profile:history:${profile}`;
const listeners = new Set<() => void>();

/** Called after every save in this tab. Returns how to stop. */
export function onHistoryChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** The saved text: another one means another history. */
export const savedHistory = (profile: string) => read(storageKey(profile));

function save(profile: string, history: SavedRecap[]): void {
  write(storageKey(profile), JSON.stringify(history));
  listeners.forEach((listener) => listener());
}

function snapshot({ id, createdAt, festival, persona, concerts }: Recap): Omit<RecapSnapshot, 'card'> {
  return {
    recapId: id,
    earnedAt: createdAt,
    year: festival.year,
    festival: festival.name,
    persona: { key: persona.key, name: persona.name, line: persona.line },
    concerts: concerts.map(({ slot, minutes }) => ({ artist: slot.artist, stage: slot.stage, startsAt: slot.startsAt, minutes })),
  };
}

function isSnapshot(value: unknown): value is SavedRecap {
  const s = value as Partial<RecapSnapshot> | null;
  return typeof s?.recapId === 'string' && typeof s.earnedAt === 'string' && typeof s.year === 'number'
    && typeof s.persona?.key === 'string' && Array.isArray(s.concerts);
}

/** Oldest first. Empty when nothing was saved, or when what was saved can't be read. */
export function loadHistory(profile: string): SavedRecap[] {
  try {
    const saved: unknown = JSON.parse(savedHistory(profile) ?? '[]');
    return Array.isArray(saved) ? saved.filter(isSnapshot).map((r) => ({ ...r, card: r.card ?? null })).sort((a, b) => a.earnedAt.localeCompare(b.earnedAt)) : [];
  } catch {
    return [];
  }
}

export function hasRecap(profile: string, recapId: string): boolean {
  return loadHistory(profile).some((r) => r.recapId === recapId);
}

/** Once per recap, as it is now: an answer can still change it. Only for the fan's own: never the demo or a friend's. */
export function recordRecap(profile: string, recap: Recap): void {
  const history = loadHistory(profile);
  const old = history.find((r) => r.recapId === recap.id);
  // The card comes from the story, with recordCard
  save(profile, [...history.filter((r) => r !== old), { card: null, ...old, ...snapshot(recap) }]);
}

export const cardIn = (profile: string, recapId: string) => loadHistory(profile).find((r) => r.recapId === recapId)?.card ?? null;

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const change = (profile: string, recap: SavedRecap) => save(profile, loadHistory(profile).map((r) => (r.recapId === recap.recapId ? recap : r)));

/** The festival ID the fan sees in the story, as it is now: here at once, then on the backend. Only for a recap that is in the history. */
export function recordCard(profile: string, recapId: string, card: FestivalCard): void {
  const recap = loadHistory(profile).find((r) => r.recapId === recapId);
  if (!recap) return;
  if (!same(recap.card, card)) change(profile, { ...recap, card, unsent: true });
  void sendCard(profile, recapId);
}

const sending = new Set<string>();

/** One at a time for each recap, so that the last card is the one that stays. What fails is sent again the next time. */
async function sendCard(profile: string, recapId: string): Promise<void> {
  const unsent = () => loadHistory(profile).find((r) => r.recapId === recapId && r.unsent);
  if (sending.has(recapId)) return;
  sending.add(recapId);
  try {
    for (let recap = unsent(); recap?.card; recap = unsent()) {
      // Another fan may have logged in since
      if (profileId(getSession('FAN')?.account ?? null) !== profile) return;
      await saveRecapCard(recapId, recap.card);
      const now = unsent();
      if (now && same(now.card, recap.card)) change(profile, { ...now, unsent: undefined });
    }
  } catch {
    // it stays unsent
  } finally {
    sending.delete(recapId);
  }
}

export function sendCards(profile: string): void {
  for (const { recapId, unsent } of loadHistory(profile)) if (unsent) void sendCard(profile, recapId);
}

/**
 * Brings the account's recaps from the backend, where those made on other devices are too. Rejects like api.ts does.
 * isCurrent: false once nobody waits for the answer, as another fan may have logged in since.
 */
export async function syncHistory(profile: string, isCurrent: () => boolean): Promise<void> {
  const before = new Map(loadHistory(profile).map((r) => [r.recapId, JSON.stringify(r)]));
  const recaps = new Map<string, SavedRecap>((await getMyRecaps()).filter(isSnapshot).map((r) => [r.recapId, r]));
  if (!isCurrent()) return;
  for (const local of loadHistory(profile)) {
    // Saved here while the list was on its way: the list may still have it as it was
    const newer = before.get(local.recapId) !== JSON.stringify(local);
    const theirs = recaps.get(local.recapId);
    if (newer || !theirs) recaps.set(local.recapId, local);
    else if (local.unsent) recaps.set(local.recapId, { ...theirs, card: local.card, unsent: true });
  }
  save(profile, [...recaps.values()]);
}
