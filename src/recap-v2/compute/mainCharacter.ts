// Rule 4: the artist the fan came for against the one they filmed.
import type { Slot } from '../../types';
import type { RecapData } from '../types';

/**
 * Undefined when nobody stands out, or with a single artist and no favourite to compare with.
 * @param counts clips per artist
 */
export function mainCharacter(counts: Map<string, number>, lineup: Slot[], favourite?: string): RecapData['mainCharacter'] {
  const name = favourite ?? mostBooked(lineup);
  const ranked = [...counts]
    .map(([artist, count]) => ({ name: artist, count }))
    .sort((a, b) => b.count - a.count || Number(b.name === name) - Number(a.name === name));
  if (!ranked.length) return undefined;
  const [mostFilmed, runnerUp] = ranked;
  if (runnerUp?.count === mostFilmed.count && mostFilmed.name !== name) return undefined;
  if (!name) return runnerUp && { mostFilmed, runnerUp };
  return { mostFilmed, favourite: { name, count: counts.get(name) ?? 0 }, favouriteFrom: favourite ? 'app' : 'schedule' };
}

/** The artist with the most sets in the program, if there is just one. */
function mostBooked(lineup: Slot[]): string | undefined {
  const sets = new Map<string, number>();
  for (const { artist } of lineup) sets.set(artist, (sets.get(artist) ?? 0) + 1);
  const [first, second] = [...sets].sort((a, b) => b[1] - a[1]);
  return first && first[1] > (second?.[1] ?? 0) ? first[0] : undefined;
}
