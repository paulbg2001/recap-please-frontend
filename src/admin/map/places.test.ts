import { describe, expect, it } from 'vitest';
import { changed, moveFront, newPlace, problem, toInput } from './places';

describe('map editor places', () => {
  const place = { ...newPlace(43.95, 28.63), name: 'Ferris wheel' };

  it('cleans what goes to the server', () => {
    expect(toInput({ ...place, name: '  Wheel ', sponsor: '  ', description: ' Up high ', radiusMeters: 30.6 }))
      .toMatchObject({ name: 'Wheel', sponsor: null, description: 'Up high', radiusMeters: 31 });
    expect(toInput({ ...place, type: 'STAGE', tokens: 30 }).tokens).toBeNull();
  });

  it('knows when the form changed', () => {
    expect(changed(place, { ...place })).toBe(false);
    expect(changed(place, { ...place, name: 'Ferris wheel ' })).toBe(false);
    expect(changed(place, { ...place, tokens: 50 })).toBe(true);
    expect(changed(null, place)).toBe(true);
  });

  it('names what is wrong before saving', () => {
    expect(problem(place)).toBeNull();
    expect(problem({ ...place, name: ' ' })).toBe('Give it a name.');
    expect(problem({ ...place, radiusMeters: 5 })).toContain('radius');
    expect(problem({ ...place, opensAt: '20:00' })).toContain('both');
    expect(problem({ ...place, opensAt: '20:00', closesAt: '20:00' })).toContain('same');
    expect(problem({ ...place, opensAt: '20:00', closesAt: '02:00' })).toBeNull();
  });

  describe('front row', () => {
    const stage = { ...place, name: 'Main Stage', type: 'STAGE' as const, tokens: null };
    const square: [number, number][] = [[43.9501, 28.6301], [43.9501, 28.6305], [43.9504, 28.6305], [43.9504, 28.6301]];

    it('goes to the server only for stages', () => {
      expect(toInput({ ...stage, front: square }).front).toEqual(square);
      expect(toInput({ ...stage, front: undefined }).front).toBeNull();
      expect(toInput({ ...stage, front: [] }).front).toEqual([]);
      expect(toInput({ ...stage, type: 'ACTIVITY', front: square }).front).toBeNull();
    });

    it('an emptied area is no change when there was none', () => {
      expect(changed({ ...stage, front: null }, { ...stage, front: [] })).toBe(false);
      expect(changed({ ...stage, front: square }, { ...stage, front: [] })).toBe(true);
      expect(changed({ ...stage, front: square }, { ...stage, front: square.slice(0, 3) })).toBe(true);
    });

    it('needs 3 to 12 corners near the stage', () => {
      expect(problem({ ...stage, front: square })).toBeNull();
      expect(problem({ ...stage, front: [] })).toBeNull();
      expect(problem({ ...stage, front: square.slice(0, 2) })).toContain('at least 3');
      expect(problem({ ...stage, front: Array(13).fill(square[0]) })).toContain('at most 12');
      expect(problem({ ...stage, front: [...square.slice(0, 3), [43.96, 28.63]] })).toContain('too far');
    });

    it('moves with its stage', () => {
      expect(moveFront([[1, 2], [3, 4]], 0.5, -1)).toEqual([[1.5, 1], [3.5, 3]]);
      expect(moveFront(null, 1, 1)).toBeNull();
    });
  });
});
