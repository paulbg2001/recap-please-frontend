import { describe, expect, it } from 'vitest';
import { nearestInk, toDots } from './logoShapes';

/** A filled image, green on the left half and pink on the right. */
function image(width: number, height: number) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) data.set(i % width < width / 2 ? [0, 255, 0, 255] : [255, 79, 216, 255], i * 4);
  return { data, width, height };
}

describe('toDots', () => {
  it('never uses more dots than allowed, and keeps them in the box', () => {
    const { dots, pitch } = toDots(image(80, 40), 100);
    expect(dots.length).toBeGreaterThan(50);
    expect(dots.length).toBeLessThanOrEqual(100);
    expect(pitch).toBeGreaterThan(0);
    expect(dots.every((d) => d.x >= 0 && d.x <= 1 && d.y >= 0 && d.y <= 1)).toBe(true);
  });

  it('goes left to right and keeps the colours', () => {
    const { dots } = toDots(image(80, 40), 100);
    expect(dots[0].color).toBe(1);
    expect(dots.at(-1)?.color).toBe(2);
    expect(dots.every((d, i) => !i || d.x >= dots[i - 1].x)).toBe(true);
  });

  it('has no dots for an empty image', () => {
    expect(toDots({ data: new Uint8ClampedArray(40 * 40 * 4), width: 40, height: 40 }, 10).dots).toEqual([]);
  });
});

it('nearestInk forgives blurred edges', () => {
  expect(nearestInk(240, 240, 230)).toBe(0);
  expect(nearestInk(20, 200, 10)).toBe(1);
  expect(nearestInk(240, 90, 200)).toBe(2);
});
