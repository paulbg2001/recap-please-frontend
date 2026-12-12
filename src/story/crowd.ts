/** A guess at most this far from the average is "so close". */
const CLOSE_BY = 2;

export type Verdict = 'on' | 'close' | 'far';

export function crowdVerdict(guess: number, average: number): Verdict {
  const off = Math.abs(guess - average);
  if (off === 0) return 'on';
  return off <= CLOSE_BY ? 'close' : 'far';
}

/** Column heights in percent: the bigger of the two fills the chart. */
export function duelHeights(yours: number, average: number): { you: number; avg: number } {
  const max = Math.max(yours, average, 1);
  return { you: (yours / max) * 100, avg: (average / max) * 100 };
}
