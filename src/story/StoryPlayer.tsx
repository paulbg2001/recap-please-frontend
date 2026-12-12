// from prototype: go, tick, gestures
import { useCallback, useEffect, useRef, useState, type FC, type PointerEvent } from 'react';
import type { Recap, Shot, SlideProps } from '../types';
import { STORY_RESTART, STORY_TAP, tapDirection, type TapStart } from './tapToNavigate';
import './StoryPlayer.css';

/** duration in ms; 0 = manual, the fan taps to continue. */
export type SlideDef = { key: string; duration: number; Component: FC<SlideProps> };

type Props = {
  slides: SlideDef[];
  recap: Recap;
  shots: Shot[];
  initialSlide?: number;
  /** Opens My Profile; gets the current slide, to come back to it. */
  onProfile?: (index: number) => void;
  onHome?: (index: number) => void;
};

const HOLD_MS = 220;

export function StoryPlayer({ slides, recap, shots, initialSlide = 0, onProfile, onHome }: Props) {
  // visit is part of the slide's key: each visit remounts it, so its animations start over
  const [{ index, visit }, setPosition] = useState(() => ({
    index: Math.min(Math.max(initialSlide || 0, 0), slides.length - 1),
    visit: 0,
  }));
  const [paused, setPaused] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const bars = useRef<(HTMLElement | null)[]>([]);
  const elapsed = useRef(0);
  const down = useRef<TapStart | null>(null);
  const holdTimer = useRef(0);

  const slide = slides[index];

  const move = useCallback((step: -1 | 1) => {
    setPosition((p) => {
      const next = p.index + step;
      if (next >= slides.length) return p;
      return { index: Math.max(next, 0), visit: p.visit + 1 };
    });
  }, [slides.length]);

  useEffect(() => {
    elapsed.current = 0;
    bars.current.forEach((bar, k) => {
      if (bar) bar.style.width = k < index ? '100%' : '0%';
    });
  }, [index, visit]);

  useEffect(() => {
    const { duration } = slide;
    if (!duration || paused) return;
    let last = 0;
    let raf = requestAnimationFrame(function tick(now) {
      // capped, so coming back to a hidden tab doesn't skip the slide
      elapsed.current += last ? Math.min(now - last, 100) : 0;
      last = now;
      const bar = bars.current[index];
      if (bar) bar.style.width = `${Math.min(100, (elapsed.current / duration) * 100)}%`;
      if (elapsed.current < duration) raf = requestAnimationFrame(tick);
      else move(1);
    });
    return () => cancelAnimationFrame(raf);
  }, [slide, index, visit, paused, move]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const tap = (e: Event) => {
      const r = el.getBoundingClientRect();
      move(tapDirection((e as CustomEvent<number>).detail, r.left, r.width));
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') move(1);
      if (e.key === 'ArrowLeft') move(-1);
    };
    const restart = () => setPosition((p) => ({ index: 0, visit: p.visit + 1 }));
    el.addEventListener(STORY_TAP, tap);
    el.addEventListener(STORY_RESTART, restart);
    window.addEventListener('keydown', key);
    return () => {
      el.removeEventListener(STORY_TAP, tap);
      el.removeEventListener(STORY_RESTART, restart);
      window.removeEventListener('keydown', key);
      clearTimeout(holdTimer.current);
    };
  }, [move]);

  function release() {
    clearTimeout(holdTimer.current);
    down.current = null;
    setPaused(false);
  }

  function onPointerDown(e: PointerEvent) {
    if (e.button !== 0 || (e.target as Element).closest('[data-interactive]')) return;
    down.current = { x: e.clientX, y: e.clientY, t: performance.now() };
    holdTimer.current = window.setTimeout(() => setPaused(true), HOLD_MS);
  }

  function onPointerUp(e: PointerEvent<HTMLDivElement>) {
    const start = down.current;
    release();
    if (!start) return;
    const held = performance.now() - start.t > HOLD_MS;
    const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y) > 12;
    if (held || moved) return;
    const r = e.currentTarget.getBoundingClientRect();
    move(tapDirection(e.clientX, r.left, r.width));
  }

  return (
    <div
      ref={root}
      className={`story ${paused ? 'paused' : ''}`}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={release}
      onPointerLeave={release}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="bars" aria-hidden="true">
        {slides.map((s, k) => (
          <div key={s.key} className={`bar ${s.duration ? '' : 'manual'} ${k === index ? 'cur' : ''}`}>
            <i ref={(el) => void (bars.current[k] = el)} />
          </div>
        ))}
      </div>
      <div className="story-top">
        <span>Recap, <span className="text-green">Please!</span></span>
        <span className="year">BP {recap.festival.year}</span>
        {onHome && <button type="button" data-interactive onClick={() => onHome(index)}>Home</button>}
        {onProfile && <button type="button" data-interactive onClick={() => onProfile(index)}>My Profile</button>}
      </div>
      <div key={`${slide.key}-${visit}`} className="slide" data-k={slide.key}>
        <slide.Component recap={recap} shots={shots} active />
        {!slide.duration && index < slides.length - 1 && <span className="continue">Tap right</span>}
      </div>
    </div>
  );
}
