import { describe, expect, it } from 'vitest';
import { nightOf } from './nights';

describe('nightOf', () => {
  it('names the night a set belongs to', () => {
    expect(nightOf('2026-07-08T20:30:00')).toBe('Wed 8 Jul');
    expect(nightOf('2026-07-08T23:00:00')).toBe('Wed 8 Jul');
  });

  it('puts sets after midnight on the night before', () => {
    expect(nightOf('2026-07-09T00:30:00')).toBe('Wed 8 Jul');
    expect(nightOf('2026-07-09T11:59:00')).toBe('Wed 8 Jul');
    expect(nightOf('2026-07-09T12:00:00')).toBe('Thu 9 Jul');
  });

  it('crosses months', () => {
    expect(nightOf('2026-08-01T02:00:00')).toBe('Fri 31 Jul');
  });
});
