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
      { x: 0, y: 0, lat: 43.968, lng: 28.636 }, { x: 1080, y: 0, lat: 43.968, lng: 28.646 }, { x: 0, y: 820, lat: 43.960, lng: 28.636 },
    ];
    const [main] = heatSpots({ plan, zoneHours }, { ...map, calibration })!;
    expect(main.x).toBeCloseTo(576.7, 0);
    expect(main.y).toBeCloseTo(408, 0);
  });

  it('lands on the same spots with the calibration the backend ships (Maps.SHIPPED_CALIBRATION)', () => {
    const calibration = [
      [43, 90, 43.96684, 28.64106], [225, 302, 43.96551, 28.64159], [255, 487, 43.96456, 28.64137], [515, 525, 43.96393, 28.64307],
      [515, 170, 43.96559, 28.64387], [870, 525, 43.96333, 28.64535], [990, 790, 43.96181, 28.64573], [450, 598, 43.96356, 28.6428],
    ].map(([x, y, lat, lng]) => ({ x, y, lat, lng }));
    const all = ['Main Stage', 'Beach Stage', 'Club Stage'].map((stage) => ({ stage, hours: 1 }));
    const byHand = heatSpots({ plan, zoneHours: all }, map)!;
    heatSpots({ plan, zoneHours: all }, { ...map, calibration })!.forEach((spot, i) => {
      expect(Math.hypot(spot.x - byHand[i].x, spot.y - byHand[i].y)).toBeLessThan(5);
    });
  });

  it('gives up on a map it knows nothing about, or a stage outside it', () => {
    expect(heatSpots({ plan, zoneHours }, { ...map, width: 2000 })).toBeNull();
    const calibration = [{ x: 0, y: 0, lat: 45, lng: 25 }, { x: 1080, y: 0, lat: 45, lng: 25.01 }, { x: 0, y: 820, lat: 44.99, lng: 25 }];
    expect(heatSpots({ plan, zoneHours }, { ...map, calibration })).toBeNull();
  });
});
