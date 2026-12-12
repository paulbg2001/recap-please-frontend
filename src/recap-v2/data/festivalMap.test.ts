import { describe, expect, it } from 'vitest';
import type { FestivalMap } from '../../types';
import { DEMO_STAGES } from './demo';
import { heatSpots } from './festivalMap';
import { planOf } from './mapPlan';

const map: FestivalMap = { imageUrl: '/map.jpg', width: 1080, height: 820, calibration: [] };
const plan = planOf(DEMO_STAGES);
const zoneHours = [{ stage: 'Main Stage', hours: 8 }, { stage: 'Beach Stage', hours: 2 }, { stage: 'Sponsor bar', hours: 9 }];

describe('heat on the festival map (track 06)', () => {
  it('puts each stage on its spot, with the area following the hours', () => {
    const spots = heatSpots({ plan, zoneHours }, map);
    expect(spots?.map((s) => [s.label, s.x, s.y])).toEqual([['MAIN', 257, 590], ['BEACH', 575, 600]]);
    expect(spots![1].radius).toBeCloseTo(spots![0].radius / 2);
  });

  it('uses the GPS calibration once the organizer made one', () => {
    const calibration = [
      { x: 0, y: 0, lat: 43.954, lng: 28.632 }, { x: 1080, y: 0, lat: 43.954, lng: 28.642 }, { x: 0, y: 820, lat: 43.946, lng: 28.632 },
    ];
    const [main] = heatSpots({ plan, zoneHours }, { ...map, calibration })!;
    expect(main.x).toBeCloseTo(486, 0);
    expect(main.y).toBeCloseTo(358.75, 0);
  });

  it('gives up on a map it knows nothing about, or a stage outside it', () => {
    expect(heatSpots({ plan, zoneHours }, { ...map, width: 2000 })).toBeNull();
    const calibration = [{ x: 0, y: 0, lat: 45, lng: 25 }, { x: 1080, y: 0, lat: 45, lng: 25.01 }, { x: 0, y: 820, lat: 44.99, lng: 25 }];
    expect(heatSpots({ plan, zoneHours }, { ...map, calibration })).toBeNull();
  });
});
