import { describe, expect, it } from 'vitest';
import {
  CalibrationError, distanceMeters, fromCalibration, metersToPixels, parseLatLng, residualsMeters,
  type CalibrationPoint,
} from './mapTransform';

const W = 1080;
const H = 820;

/** A made-up exact map: 1 px = 1e-5 degrees, north up. */
const exact = (x: number, y: number): CalibrationPoint => ({ x, y, lat: 43.953 - y * 1e-5, lng: 28.633 + x * 1e-5 });
const CORNERS = [exact(60, 60), exact(1020, 60), exact(60, 760), exact(1020, 760)];

describe('fromCalibration', () => {
  it('goes pixel → GPS → pixel within a pixel', () => {
    const t = fromCalibration(CORNERS, W, H);
    for (const [x, y] of [[0, 0], [540, 410], [1079, 819], [300, 700]]) {
      const { lat, lng } = t.toLatLng(x, y);
      const back = t.toPixel(lat, lng);
      expect(Math.abs(back.x - x)).toBeLessThan(1);
      expect(Math.abs(back.y - y)).toBeLessThan(1);
    }
  });

  it('puts a known point where it belongs', () => {
    const t = fromCalibration(CORNERS, W, H);
    const p = t.toPixel(43.953 - 410 * 1e-5, 28.633 + 540 * 1e-5);
    expect(p.x).toBeCloseTo(540, 3);
    expect(p.y).toBeCloseTo(410, 3);
  });

  it('works with exactly 3 points', () => {
    const t = fromCalibration(CORNERS.slice(0, 3), W, H);
    expect(t.toLatLng(1020, 760).lat).toBeCloseTo(CORNERS[3].lat, 8);
  });

  it('refuses points on a line', () => {
    expect(() => fromCalibration([exact(10, 10), exact(500, 400), exact(1000, 800)], W, H)).toThrow(CalibrationError);
    expect(() => fromCalibration([exact(10, 10), exact(500, 400)], W, H)).toThrow('Add at least 3 points.');
  });

  it('refuses points that all have the same GPS position', () => {
    const same = CORNERS.map((p) => ({ ...p, lat: 43.95, lng: 28.63 }));
    expect(() => fromCalibration(same, W, H)).toThrow('same GPS position');
  });
});

describe('residualsMeters', () => {
  it('is zero on an exact map and shows the point that was clicked wrong', () => {
    const t = fromCalibration(CORNERS, W, H);
    expect(Math.max(...residualsMeters(CORNERS, t))).toBeLessThan(0.01);

    // With 6 points, one pasted 100 m too far north stands out (with 4 corners the fit shares it out evenly:
    // that's why the wizard recommends 6)
    const six = [...CORNERS, exact(540, 410), exact(300, 600)];
    const noisy = six.map((p, i) => (i === 4 ? { ...p, lat: p.lat + 100 / 111_320 } : p));
    const errors = residualsMeters(noisy, fromCalibration(noisy, W, H));
    expect(errors[4]).toBeGreaterThan(50);
    expect(errors.indexOf(Math.max(...errors))).toBe(4);
  });
});

describe('metersToPixels', () => {
  it('turns a radius in metres into pixels at that spot', () => {
    const t = fromCalibration(CORNERS, W, H);
    // 1 px = 1e-5° of latitude ≈ 1.11 m; east-west a bit less at 44°N, so the average is in between
    const r = metersToPixels(t, 43.95, 28.636, 100);
    expect(r).toBeGreaterThan(85);
    expect(r).toBeLessThan(130);
  });
});

describe('helpers', () => {
  it('measures distances', () => {
    expect(distanceMeters(43.95, 28.63, 43.95, 28.63)).toBe(0);
    expect(distanceMeters(43.95, 28.63, 43.951, 28.63)).toBeCloseTo(111.2, 0);
  });

  it('reads coordinates pasted from Google Maps', () => {
    expect(parseLatLng('43.9505, 28.6365')).toEqual({ lat: 43.9505, lng: 28.6365 });
    expect(parseLatLng(' 43.9505 28.6365 ')).toEqual({ lat: 43.9505, lng: 28.6365 });
    expect(parseLatLng('43.9505°, 28.6365°')).toEqual({ lat: 43.9505, lng: 28.6365 });
    expect(parseLatLng('Costinești')).toBeNull();
    expect(parseLatLng('95, 28')).toBeNull();
  });
});
