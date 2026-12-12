import { describe, expect, it } from 'vitest';
import { festivalInstant, yearOf } from './nextYear';

describe('next year', () => {
  it('reads the festival clock in Romanian time, summer and winter', () => {
    expect(festivalInstant('2027-07-07T16:00:00')).toBe(Date.parse('2027-07-07T16:00:00+03:00'));
    expect(festivalInstant('2027-01-15T12:00:00')).toBe(Date.parse('2027-01-15T12:00:00+02:00'));
  });

  it('takes the year from the date', () => {
    expect(yearOf('2027-07-07T16:00:00')).toBe(2027);
    expect(yearOf(null)).toBeNull();
  });
});
