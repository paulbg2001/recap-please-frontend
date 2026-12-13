import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AutoResume, RESUME_AFTER_MS } from './autoResume';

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
    auto.interrupt(300, false, true);
    auto.finger(true);
    auto.finger(false);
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
    auto.interrupt(100, true);
    auto.finger(true);
    auto.scrolled(300);
    wait();
    expect(resume).not.toHaveBeenCalled();
    auto.finger(false);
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
