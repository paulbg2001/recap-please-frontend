// The vote list as the organizer edits it: pure helpers, tested on their own.
import type { ArtistVotes, VoteCandidate } from '../../types';

/** Same limits as the backend. */
export const MAX_NAME = 40;
export const MAX_CANDIDATES = 100;

/** "Rosalía", " rosalia " and "ROSALIA" are one name, as the backend counts votes. */
export const nameKey = (name: string) =>
  name.normalize('NFKD').replace(/\p{M}/gu, '').trim().replace(/\s+/g, ' ').toLowerCase();

/** What goes to the server: trimmed names, no empty rows. */
export function clean(list: VoteCandidate[]): VoteCandidate[] {
  return list.map((c) => ({ name: c.name.trim().replace(/\s+/g, ' '), relatedTo: c.relatedTo }))
    .filter((c) => c.name);
}

export function changed(saved: VoteCandidate[], draft: VoteCandidate[]): boolean {
  return JSON.stringify(clean(saved)) !== JSON.stringify(clean(draft));
}

/** What's wrong before saving, or null. */
export function problem(list: VoteCandidate[], lineup: string[]): string | null {
  const names = clean(list);
  if (names.length > MAX_CANDIDATES) return `At most ${MAX_CANDIDATES} artists.`;
  const long = names.find((c) => c.name.length > MAX_NAME);
  if (long) return `${long.name.slice(0, 20)}… is longer than ${MAX_NAME} letters.`;
  const seen = new Set<string>();
  for (const c of names) {
    if (seen.has(nameKey(c.name))) return `${c.name} is on the list twice.`;
    seen.add(nameKey(c.name));
  }
  const playing = new Set(lineup.map(nameKey));
  const already = names.find((c) => playing.has(nameKey(c.name)));
  if (already) return `${already.name} is in this year's lineup: fans never see them as an option.`;
  return null;
}

export function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** The results with what the organizer needs next to each name: was it on the list, or typed by fans. */
export function withOrigin(results: ArtistVotes[], list: VoteCandidate[]): (ArtistVotes & { offered: boolean })[] {
  const offered = new Set(list.map((c) => nameKey(c.name)));
  return results.map((r) => ({ ...r, offered: offered.has(nameKey(r.artist)) }));
}
