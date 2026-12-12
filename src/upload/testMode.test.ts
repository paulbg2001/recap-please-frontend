import { describe, expect, it, vi } from 'vitest';
import type { PhotoPoint, Slot, Stage } from '../types';
import { retimeShots, setsFor, stagePhotos, testMode } from './testMode';

const slot = (id: number, stage: string, startsAt: string, endsAt: string): Slot => ({ id, artist: `Artist ${id}`, stage, startsAt, endsAt });
const lineup = [
  slot(3, 'Beach', '2026-07-09T23:00:00', '2026-07-10T00:00:00'),
  slot(1, 'Main', '2026-07-08T21:00:00', '2026-07-08T22:00:00'),
  slot(2, 'Main', '2026-07-08T23:00:00', '2026-07-09T00:30:00'),
];
const stages = [
  { id: 1, name: 'Main', type: 'STAGE', lat: 43.95, lng: 28.63, radiusMeters: 50 },
  { id: 2, name: 'Beach', type: 'STAGE', lat: 43.94, lng: 28.64, radiusMeters: 50 },
] as Stage[];
const photo = (id: string, takenAt: string | null = null): PhotoPoint => ({ id, takenAt, offset: '+02:00', lat: null, lng: null });

describe('test mode', () => {
  it('turns on for the tab with ?test and off with ?test=off', () => {
    const store = new Map<string, string>();
    vi.stubGlobal('sessionStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v); },
      removeItem: (k: string) => { store.delete(k); },
    });
    expect(testMode('')).toBe(false);
    expect(testMode('?test')).toBe(true);
    expect(testMode('')).toBe(true);
    expect(testMode('?test=off')).toBe(false);
    expect(testMode('')).toBe(false);
    vi.unstubAllGlobals();
  });

  it('spreads about three photos a set, at most 8 sets', () => {
    expect(setsFor(1, 10)).toBe(1);
    expect(setsFor(7, 10)).toBe(3);
    expect(setsFor(60, 10)).toBe(8);
    expect(setsFor(60, 2)).toBe(2);
  });

  it('gives every photo the time and the stage of a set, in the order they were taken', () => {
    const points = [photo('b', '2019-05-01T10:00:00'), photo('none'), photo('a', '2019-04-01T10:00:00'), photo('c'), photo('d'), photo('e'), photo('f')];
    const placed = stagePhotos(points, lineup, stages);
    expect(placed.map((p) => p.id)).toEqual(points.map((p) => p.id));
    for (const p of placed) {
      expect(p.takenAt).toMatch(/^2026-07-(08|09|10)T\d\d:\d\d:00$/);
      expect(p.offset).toBeNull();
      expect(p.lat).not.toBeNull();
    }
    const byId = Object.fromEntries(placed.map((p) => [p.id, p]));
    // The older photo first: it lands on the first set, inside its hours
    expect(byId.a.takenAt! < byId.b.takenAt!).toBe(true);
    expect(byId.a.takenAt! > '2026-07-08T21:00:00' && byId.a.takenAt! < '2026-07-08T22:00:00').toBe(true);
    expect(byId.a.lat).toBe(43.95);
    // The last ones on the last set, at the Beach stage
    expect(byId.f.lat).toBe(43.94);
  });

  it('leaves the photos alone when there is no program', () => {
    const points = [photo('a')];
    expect(stagePhotos(points, [], stages)).toBe(points);
  });

  it('prints the new time on the photos', () => {
    const shots = [{ id: 'a', url: null, rotate: 0 as const, time: '10:00', bigUrl: null }];
    expect(retimeShots(shots, [{ ...photo('a'), takenAt: '2026-07-08T21:20:00' }])[0].time).toBe('21:20');
  });
});
