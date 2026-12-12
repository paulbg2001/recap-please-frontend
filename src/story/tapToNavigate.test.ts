import { describe, expect, it } from 'vitest';
import { tapDirection } from './tapToNavigate';

describe('tapDirection', () => {
  it('goes back on the first 30% of the width', () => {
    expect(tapDirection(100, 100, 400)).toBe(-1);
    expect(tapDirection(219, 100, 400)).toBe(-1);
  });

  it('goes forward everywhere else', () => {
    expect(tapDirection(220, 100, 400)).toBe(1);
    expect(tapDirection(499, 100, 400)).toBe(1);
  });
});
