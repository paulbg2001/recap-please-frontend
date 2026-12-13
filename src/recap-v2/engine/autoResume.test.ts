import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AutoResume, HOLD_MS, RESUME_AFTER_MS } from './autoResume';

describe('AutoResume', () => {
  const resume = vi.fn();
  let auto: AutoResume;
  beforeEach(() => {
    vi.useFakeTimers();
    resume.mockClear();
    auto = new AutoResume(resume);
  });
  afterEach(() => { vi.useRealTimers(); });
  const wait = () => vi.advanceTimersByTime(RESUME_AFTER_MS);

  it('resumes after the fan scrolls', () => {
    auto.interrupt(100, true);
    auto.scrolled(300);
    wait();
    expect(resume).toHaveBeenCalledOnce();
  });

  it('resumes after a touchpad whose last steps barely move the page', () => {
    auto.interrupt(100, true);
    auto.scrolled(160);
    auto.interrupt(160, false);
    auto.scrolled(161);
    wait();
    expect(resume).toHaveBeenCalledOnce();
  });

  it('stays paused after a tap that follows a scroll', () => {
    auto.interrupt(100, true);
    auto.scrolled(300);
    auto.press(300, false, false);
    auto.release();
    wait();
    expect(resume).not.toHaveBeenCalled();
  });

  const touch = (ms: number, { playing = true, control = false, slid = false } = {}) => {
    auto.press(100, playing, control);
    vi.advanceTimersByTime(ms);
    if (slid) auto.drag();
    auto.release();
  };

  it('resumes as soon as a hold is let go', () => {
    touch(HOLD_MS);
    expect(resume).toHaveBeenCalledOnce();
  });

  it('stays paused after a short touch, a held control or a drag', () => {
    touch(HOLD_MS - 1);
    touch(HOLD_MS, { control: true });
    touch(HOLD_MS, { slid: true });
    wait();
    expect(resume).not.toHaveBeenCalled();
  });

  it('is not restarted by a hold when a tap had stopped it', () => {
    touch(50);
    touch(HOLD_MS, { playing: false });
    wait();
    expect(resume).not.toHaveBeenCalled();
  });

  it('stays paused after a tap', () => {
    auto.interrupt(100, true);
    auto.scrolled(101);
    wait();
    expect(resume).not.toHaveBeenCalled();
  });

  it('waits for the finger to lift', () => {
    auto.press(100, true, false);
    auto.drag();
    auto.scrolled(300);
    wait();
    expect(resume).not.toHaveBeenCalled();
    auto.release();
    wait();
    expect(resume).toHaveBeenCalledOnce();
  });

  it('leaves alone a story the fan never started, or stopped with the button', () => {
    auto.interrupt(100, false);
    auto.scrolled(300);
    auto.interrupt(300, true);
    auto.cancel();
    auto.scrolled(500);
    wait();
    expect(resume).not.toHaveBeenCalled();
  });
});
