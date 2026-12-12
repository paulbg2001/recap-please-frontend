import { describe, expect, it } from 'vitest';
import { mockRecap } from '../mockRecap';
import { caption, photoSrc, posterFacts } from './posterFacts';

describe('posterFacts', () => {
  it('shows the four numbers of the recap', () => {
    expect(posterFacts(mockRecap).map((f) => f.value)).toEqual(['31h', '14', 'Main', '05:12']);
  });

  it('writes the caption', () => {
    expect(caption(mockRecap)).toBe(
      'My Beach, Please! 2026: 31h at the stage, 14 sets, last one out at 05:12. #ReplayPlease #BeachPlease',
    );
  });

  it('never says 0h', () => {
    expect(posterFacts({ ...mockRecap, totalMinutes: 20 })[0].value).toBe('20m');
  });
});

describe('photoSrc', () => {
  const shot = { id: 'a', url: 'small', rotate: 0 as const, time: null, bigUrl: null };

  it('prefers the big copy and skips sideways thumbnails', () => {
    expect(photoSrc({ ...shot, bigUrl: 'big', rotate: 90 })).toBe('big');
    expect(photoSrc(shot)).toBe('small');
    expect(photoSrc({ ...shot, rotate: 90 })).toBeNull();
    expect(photoSrc(undefined)).toBeNull();
  });
});
