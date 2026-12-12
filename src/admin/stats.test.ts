import { describe, expect, it } from 'vitest';
import type { ConcertStat } from '../types';
import { formatCount, maxOf, percentOf, topConcerts } from './stats';

const stat = (id: number, fans: number | null, startsAt = '2026-07-08T23:00:00'): ConcertStat => ({
  slot: { id, artist: `A${id}`, stage: 'Main Stage', startsAt, endsAt: startsAt },
  fans,
  avgMinutes: fans == null ? null : 40,
  rating: null,
  ratings: 0,
});

describe('topConcerts', () => {
  it('ranks by fans, hidden sets last, and keeps the first n', () => {
    const top = topConcerts([stat(1, 120), stat(2, null), stat(3, 900), stat(4, 300)], 3);
    expect(top.map((s) => s.slot.id)).toEqual([3, 4, 1]);
  });

  it('breaks ties by start time', () => {
    const top = topConcerts([stat(1, 50, '2026-07-09T22:00:00'), stat(2, 50, '2026-07-08T22:00:00')]);
    expect(top.map((s) => s.slot.id)).toEqual([2, 1]);
  });
});

describe('numbers', () => {
  it('finds the max of a heatmap, ignoring hidden cells', () => {
    expect(maxOf([[1, null, 7], [null, 3]])).toBe(7);
    expect(maxOf([[null]])).toBe(0);
  });

  it('turns a value into a share of the max', () => {
    expect(percentOf(50, 200)).toBe(25);
    expect(percentOf(5, 0)).toBe(0);
  });

  it('formats big counts', () => {
    expect(formatCount(1_920_000)).toBe('1.9M');
    expect(formatCount(2_000_000)).toBe('2M');
    expect(formatCount(21_340)).toBe('21,340');
  });
});
