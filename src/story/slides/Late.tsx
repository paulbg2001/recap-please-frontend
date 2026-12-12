// from prototype: .s-late, NIGHT, setNight, enter.late, nightScrub
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { formatClock } from '../../lib/format';
import type { SlideProps } from '../../types';
import { buzz } from '../../ui/buzz';
import { Display } from '../../ui/Display';
import { Kicker } from '../../ui/Kicker';
import { reducedMotion } from '../../ui/reducedMotion';
import { clockAt, nightRun } from '../recapViews';
import { tapToNavigate, type TapStart } from '../tapToNavigate';
import './Late.css';

const RUN_MS = 2600;
/** Haptic ticks over the whole night while dragging. */
const TICKS = 30;

export function Late({ recap, active }: SlideProps) {
  const { at, night, stage } = recap.latestPhoto;
  const { from, to, sunrise } = nightRun(at);
  const [progress, setProgress] = useState(0);
  const [ran, setRan] = useState(false);
  const drag = useRef<(TapStart & { progress: number; tick: number }) | null>(null);

  useEffect(() => {
    if (!active) return;
    const t0 = performance.now();
    const ms = reducedMotion() ? 0 : RUN_MS;
    let raf = requestAnimationFrame(function step(now) {
      const p = ms ? Math.min(1, Math.max(0, now - t0) / ms) : 1;
      setProgress(1 - (1 - p) ** 4);
      if (p < 1) raf = requestAnimationFrame(step);
      else setRan(true);
    });
    return () => cancelAnimationFrame(raf);
  }, [active]);

  function down(e: PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, t: performance.now(), progress, tick: Math.round(progress * TICKS) };
  }

  function move(e: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start) return;
    // drag up = later
    const next = Math.min(1, Math.max(0, start.progress + (start.y - e.clientY) / (e.currentTarget.clientHeight * .9)));
    setProgress(next);
    const tick = Math.round(next * TICKS);
    if (tick !== start.tick) {
      start.tick = tick;
      buzz(3);
    }
  }

  function up(e: PointerEvent<HTMLDivElement>) {
    if (drag.current) tapToNavigate(drag.current, e);
    drag.current = null;
  }

  const dawn = Math.max(0, (progress - .55) / .45);

  return (
    <div className="s-late" style={{ '--dawn': dawn.toFixed(3) } as CSSProperties}>
      <div className="dawn" />
      <div className="sun" />
      <Kicker className="rise">Your last photo of the night</Kicker>
      <Display className="clock">{clockAt(from, to, progress)}</Display>
      <Display as="h2" className="rise [--d:2.6s]">Last one out.</Display>
      <p className="sub rise [--d:3s]">
        Night {night}{stage && `, ${stage}`}.{' '}
        {sunrise ? 'You stayed until the sun came up over the Black Sea.' : `You stayed until ${formatClock(at)}. Respect.`}
      </p>
      {ran && (
        <div className="scrub" data-interactive onPointerDown={down} onPointerMove={move} onPointerUp={up}
          onPointerCancel={() => (drag.current = null)}>
          <span className="rise [--d:.8s]">Drag up and down to replay the night</span>
        </div>
      )}
    </div>
  );
}
