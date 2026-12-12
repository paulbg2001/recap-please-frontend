import { describe, expect, it } from 'vitest';
import { crowdVerdict, duelHeights } from './crowd';

describe('crowdVerdict', () => {
  it('grades the guess by its distance from the average', () => {
    expect(crowdVerdict(9, 9)).toBe('on');
    expect(crowdVerdict(10, 9)).toBe('close');
    expect(crowdVerdict(7, 9)).toBe('close');
    expect(crowdVerdict(15, 9)).toBe('far');
  });
});

describe('duelHeights', () => {
  it('fills the chart with the bigger column', () => {
    expect(duelHeights(10, 5)).toEqual({ you: 100, avg: 50 });
    expect(duelHeights(5, 10)).toEqual({ you: 50, avg: 100 });
    expect(duelHeights(0, 0)).toEqual({ you: 0, avg: 0 });
  });
});
