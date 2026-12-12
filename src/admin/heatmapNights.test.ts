import { describe, expect, it } from 'vitest';
import { clockOf, heatmapNights, pickNight } from './heatmapNights';

describe('heatmap by night', () => {
  // Wed night 20:00–02:00, then the day, then Thu night
  const times = ['2026-07-08T20:00:00', '2026-07-08T20:30:00', '2026-07-08T23:30:00', '2026-07-09T01:30:00',
    '2026-07-09T10:00:00', '2026-07-09T14:00:00', '2026-07-09T21:00:00', '2026-07-09T21:30:00'];
  const heatmap = {
    stages: ['Main Stage', 'Beach Stage'],
    times,
    values: [
      [null, 40, 120, null, null, null, 0, 55],
      [null, null, 30, 12, null, null, null, null],
    ],
  };

  it('splits by festival night, after midnight still the night before', () => {
    const nights = heatmapNights(heatmap);
    expect(nights.map((n) => n.night)).toEqual(['Wed 8 Jul', 'Thu 9 Jul']);
  });

  it('trims the hours with nobody at either end', () => {
    const [wed, thu] = heatmapNights(heatmap);
    expect(wed.times.map(clockOf)).toEqual(['20:30', '23:30', '01:30']);
    expect(wed.values).toEqual([[40, 120, null], [null, 30, 12]]);
    expect(thu.times.map(clockOf)).toEqual(['21:30']);
    expect(wed.fans).toBe(202);
  });

  it('leaves out a night with nobody and an empty heatmap', () => {
    expect(heatmapNights({ ...heatmap, values: [times.map(() => null), times.map(() => null)] })).toEqual([]);
    expect(heatmapNights({ stages: [], times: [], values: [] })).toEqual([]);
  });
});

describe('pickNight', () => {
  const night = (name: string, fans: number) => ({ night: name, times: [], values: [], fans });
  const nights = [night('Wed 8 Jul', 10), night('Thu 9 Jul', 50), night('Fri 10 Jul', 20)];

  it('is the busiest one until another is picked', () => {
    expect(pickNight(nights, null)?.night).toBe('Thu 9 Jul');
    expect(pickNight(nights, 'Fri 10 Jul')?.night).toBe('Fri 10 Jul');
  });

  it('goes back to the busiest when the picked one is gone, and copes with none', () => {
    expect(pickNight(nights, 'Sun 12 Jul')?.night).toBe('Thu 9 Jul');
    expect(pickNight([], null)).toBeUndefined();
  });
});
