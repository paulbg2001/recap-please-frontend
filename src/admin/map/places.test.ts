import { describe, expect, it } from 'vitest';
import { changed, newPlace, problem, toInput } from './places';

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
});
