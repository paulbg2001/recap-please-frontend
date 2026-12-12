import { describe, expect, it } from 'vitest';
import { LookAround, wrap } from './LookAround';
import { isReading, isWordShown, overlayOpacity, sceneAt, stepCalm, storySpeed, trackAt, worldsAt } from './scroll';

const layout = { heroH: 800, chapterH: 1600, tracks: 3 };

describe('scroll math', () => {
  it('goes hero → tracks → outro, and stays on the outro', () => {
    expect(sceneAt(0, layout)).toBe(0);
    expect(sceneAt(500, layout)).toBeCloseTo(.5);
    expect(sceneAt(800, layout)).toBe(1);
    expect(sceneAt(800 + 1600 * .61, layout)).toBe(1);   // still reading
    expect(sceneAt(800 + 1600 * .81, layout)).toBeCloseTo(1.5);
    expect(sceneAt(800 + 1600 * 2, layout)).toBe(3);
    expect(sceneAt(99_999, layout)).toBe(4);
  });

  it('finds the track, with -1 for the hero', () => {
    expect(trackAt(799, layout).index).toBe(-1);
    expect(trackAt(800 + 1600 * 1.25, layout)).toEqual({ index: 1, local: .25 });
    expect([isReading(0, layout), isReading(900, layout), isReading(800 + 1600 * 3.1, layout)]).toEqual([false, true, false]);
  });

  it('fades the overlay in and out, and reveals words in order', () => {
    expect([0, .025, .3, .64, .68, .9].map((l) => Math.round(overlayOpacity(l) * 100) / 100)).toEqual([0, .5, 1, .5, 0, 0]);
    expect([0, 1, 2, 3].filter((j) => isWordShown(.15, j, 4))).toEqual([0, 1]);
  });

  it('calms the background while reading, and wakes it with the scroll', () => {
    const run = (from: { still: number; calm: number }, seconds: number, velocity: number, reading = true) => {
      let state = from;
      for (let t = 0; t < seconds; t += .01) state = stepCalm(state, .01, velocity, reading);
      return state;
    };
    const start = { still: 0, calm: 0 };
    expect(run(start, .45, 0).calm).toBe(0);
    const calm = run(start, 2.5, 0);
    expect(storySpeed(calm.calm)).toBeLessThan(.25);
    expect(run(calm, 2, 1).calm).toBeLessThan(.07);
    expect(run(start, 3, 0, false).calm).toBe(0);   // not on the way between tracks
  });

  it('gives the shader two neighbouring worlds', () => {
    const worlds = [0, 9, 13, 8];
    expect(worldsAt(1.25, worlds)).toEqual({ from: 9, to: 13, mix: .25 });
    expect(worldsAt(3, worlds)).toEqual({ from: 8, to: 8, mix: 0 });
  });
});

describe('looking around', () => {
  it('wraps in 360° and stops at the sides in 180°', () => {
    let now = 0;
    const look = new LookAround(() => now);
    look.lookAt(4);
    expect(look.target).toBe(4);
    look.setFull(false);
    look.lookAt(4);
    expect(look.target).toBeCloseTo(Math.PI / 2);
    expect(wrap(3 * Math.PI / 2)).toBeCloseTo(-Math.PI / 2);
    now = 1000;
    look.step(5, 1, true);
    expect(look.yaw).toBeCloseTo(Math.PI / 2, 3);   // not idle yet
    now = 6000;
    look.step(5, Math.PI / 2 / .18, true);
    expect(look.target).toBeCloseTo(.5);
  });

  it('takes the short way round with the slider', () => {
    const look = new LookAround(() => 0);
    look.yaw = 3;
    look.turnTo(-3);
    expect(look.target).toBeCloseTo(3 + (2 * Math.PI - 6));
  });
});
