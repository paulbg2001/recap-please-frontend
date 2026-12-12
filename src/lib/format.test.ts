import { describe, expect, it } from 'vitest';
import { mockRecap } from '../mockRecap';
import { formatClock, formatDate, formatDuration, plural } from './format';

describe('format', () => {
  it('formats durations the way people say them', () => {
    expect(formatDuration(160)).toBe('2h 40m');
    expect(formatDuration(45)).toBe('45m');
    expect(formatDuration(120)).toBe('2h');
  });

  it('reads the clock from festival-local time', () => {
    expect(formatClock('2026-07-11T05:12:00')).toBe('05:12');
  });

  it('writes dates without moving them to another time zone', () => {
    expect(formatDate('2026-07-13T00:05:00')).toBe('13 Jul 2026');
  });

  it('pluralizes', () => {
    expect(plural(1, 'night')).toBe('1 night');
    expect(plural(2, 'night')).toBe('2 nights');
  });
});

describe('mockRecap', () => {
  it('adds up like the prototype: 31 hours, 14 sets, Main Stage', () => {
    expect(mockRecap.totalMinutes).toBe(1860);
    expect(mockRecap.concerts).toHaveLength(14);
    const top = Object.entries(mockRecap.minutesByStage).sort((a, b) => b[1] - a[1])[0][0];
    expect(top).toBe(mockRecap.favoriteStage);
  });
});
