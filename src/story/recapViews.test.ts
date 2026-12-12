import { describe, expect, it } from 'vitest';
import { mockRecap } from '../mockRecap';
import { artistsAt, clockAt, mapPositions, nightOf, nightRun, peakShots, stagesByTime, topArtists } from './recapViews';

describe('stages', () => {
  it('orders them by time and lists who the fan saw there', () => {
    expect(stagesByTime(mockRecap)[0].stage).toBe('Main Stage');
    expect(artistsAt(mockRecap, 'Main Stage')).toEqual(['Playboi Carti', 'Future', 'Yeat', 'Quavo', 'Sheck Wes']);
  });

  it('places them on the map by GPS, north up', () => {
    const stage = (name: string, lat: number, lng: number) => ({ id: 1, name, type: 'STAGE' as const, lat, lng, radiusMeters: 100 });
    const map = mapPositions([stage('a', 43.95, 28.63), stage('b', 43.94, 28.64)]);
    expect(map.get('a')).toEqual({ x: 22, y: 32 });
    expect(map.get('b')).toEqual({ x: 78, y: 72 });
  });
});

describe('nights', () => {
  it('counts after midnight as the night before', () => {
    expect(nightOf(mockRecap, '2026-07-08T23:00:00')).toBe(1);
    expect(nightOf(mockRecap, '2026-07-09T00:30:00')).toBe(1);
    expect(nightOf(mockRecap, '2026-07-12T19:30:00')).toBe(5);
  });

  it('lists the top artists with their night', () => {
    const top = topArtists(mockRecap, 5);
    expect(top).toHaveLength(5);
    expect(top[0]).toEqual({ artist: 'Playboi Carti', stage: 'Main Stage', night: 1 });
  });
});

describe('the clock', () => {
  it('runs from 21:00 to exactly the last photo', () => {
    const { from, to, sunrise } = nightRun('2026-07-11T05:12:00');
    expect(clockAt(from, to, 0)).toBe('21:00');
    expect(clockAt(from, to, 1)).toBe('05:12');
    expect(sunrise).toBe(true);
  });

  it('starts earlier for an early night, with no sunrise', () => {
    const { from, to, sunrise } = nightRun('2026-07-11T20:15:00');
    expect(clockAt(from, to, 0)).toBe('17:15');
    expect(sunrise).toBe(false);
  });
});

describe('peakShots', () => {
  const shot = (id: string, time: string | null) => ({ id, url: null, rotate: 0 as const, time, bigUrl: null });

  it('takes the peak window first, across midnight too', () => {
    const shots = [shot('a', '21:00'), shot('b', '00:01'), shot('c', null), shot('d', '23:59')];
    expect(peakShots(shots, '2026-07-09T23:58:00', 3).map((s) => s.id)).toEqual(['b', 'd', 'a']);
  });
});
