// Rule 7: which clips are worth swiping, best first.
import type { Placed } from './placement';

const MAX = 12;

/** Ids. A clip is better at a set, from a night not shown yet, as a video, and of a length people post. */
export function swipeCandidates(placed: Placed[]): string[] {
  const left = placed.filter((p) => p.picked);
  const nights = new Set<number>();
  const chosen: string[] = [];
  const score = (p: Placed) => Number(p.set !== null) + Number(!nights.has(p.night)) + Number(p.kind === 'video')
    + Number(p.durationSec != null && p.durationSec >= 5 && p.durationSec <= 60);
  while (left.length && chosen.length < MAX) {
    const best = left.reduce((a, b) => (score(b) > score(a) ? b : a));
    left.splice(left.indexOf(best), 1);
    nights.add(best.night);
    chosen.push(best.id);
  }
  return chosen;
}
