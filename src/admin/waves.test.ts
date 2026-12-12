import { describe, expect, it } from 'vitest';
import { peakOf, runs, smoothLine } from './waves';

describe('runs', () => {
  it('breaks at hidden values', () => {
    expect(runs([null, 10, 20, null, null, 30])).toEqual([{ from: 1, values: [10, 20] }, { from: 5, values: [30] }]);
    expect(runs([null, null])).toEqual([]);
  });
});

describe('smoothLine', () => {
  it('goes through every point', () => {
    const path = smoothLine([{ x: 0, y: 10 }, { x: 30, y: 0 }, { x: 60, y: 10 }]);
    expect(path).toMatch(/^M0 10C.* 30 0C.* 60 10$/);
  });

  it('never overshoots a peak', () => {
    const path = smoothLine([{ x: 0, y: 10 }, { x: 30, y: 0 }, { x: 60, y: 0 }, { x: 90, y: 40 }]);
    const ys = path.slice(1).split(/[C ]/).map(Number).filter((_, i) => i % 2);
    expect(Math.min(...ys)).toBe(0);
    expect(Math.max(...ys)).toBe(40);
  });

  it('copes with one point and none', () => {
    expect(smoothLine([{ x: 5, y: 5 }])).toBe('M5 5');
    expect(smoothLine([])).toBe('');
  });
});

it('peakOf ignores hidden values', () => {
  expect(peakOf([null, 4, 9, 9])).toEqual({ index: 2, value: 9 });
  expect(peakOf([null])).toBeNull();
});
