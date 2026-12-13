import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { snapTop } from './scroll';
import { SNAP_AFTER_MS, SnapTimer } from './snapTimer';

describe('snapTop', () => {
  const layout = { heroH: 800, chapterH: 1000, tracks: 3 };
  const middle = (i: number) => 800 + 1000 * i + 300;

  it('leaves a slide that is fully shown', () => {
    expect(snapTop(middle(1), true, layout)).toBeNull();
    expect(snapTop(middle(1) + 200, false, layout)).toBeNull();
  });

  it('goes to the middle of the slide in the way of the scroll', () => {
    expect(snapTop(1800, true, layout)).toBe(middle(1));
    expect(snapTop(2500, true, layout)).toBe(middle(2));
    expect(snapTop(1900, false, layout)).toBe(middle(0));
    expect(snapTop(2500, false, layout)).toBe(middle(1));
  });

  it('handles the hero and the outro', () => {
    expect(snapTop(100, true, layout)).toBeNull();
    expect(snapTop(500, true, layout)).toBe(middle(0));
    expect(snapTop(500, false, layout)).toBe(0);
    expect(snapTop(850, false, layout)).toBe(0);
    expect(snapTop(3500, true, layout)).toBe(3800);
    expect(snapTop(3900, true, layout)).toBeNull();
  });
});

describe('SnapTimer', () => {
  const settle = vi.fn();
  let snap: SnapTimer;
  beforeEach(() => {
    vi.useFakeTimers();
    settle.mockClear();
    snap = new SnapTimer(settle);
  });
  afterEach(() => { vi.useRealTimers(); });
  const wait = (ms = SNAP_AFTER_MS) => vi.advanceTimersByTime(ms);

  it('settles once a flick ends', () => {
    snap.press(100);
    snap.scrolled(300);
    snap.release();
    snap.scrolled(400);
    wait();
    expect(settle).toHaveBeenCalledExactlyOnceWith(400, true);
  });

  it('keeps the place of a finger that stays', () => {
    snap.press(500);
    snap.scrolled(300);
    wait(1000);
    snap.release();
    wait();
    expect(settle).not.toHaveBeenCalled();
  });

  it('keeps the place when touched within the window', () => {
    snap.gesture(100);
    snap.scrolled(300);
    wait(SNAP_AFTER_MS - 1);
    snap.press(300);
    snap.release();
    wait();
    expect(settle).not.toHaveBeenCalled();
  });

  it('ignores scrolling the fan did not do', () => {
    snap.scrolled(300);
    wait();
    expect(settle).not.toHaveBeenCalled();
  });
});
