// The story's WebGL worlds (recap-v2/engine) behind every other screen. Another world: the same noisy transition as between tracks.
import { useEffect, useRef } from 'react';
import { Background } from '../recap-v2/engine/Background';
import { BPM } from '../recap-v2/engine/Beat';
import { reducedMotion } from './reducedMotion';
import './WorldBackdrop.css';

const MAX_FRAME_S = .05;
const TRANSITION_S = 1.1;
/** The moment shown when the phone asks for no motion. */
const STILL_T = 12;

type Props = {
  /** Id in worlds.frag.ts. */
  world: number;
  /** Less detail: for pages that are about something else. */
  light?: boolean;
  className?: string;
};

export function WorldBackdrop({ world, light = false, className = '' }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const wanted = useRef(world);
  const redraw = useRef<(() => void) | null>(null);

  useEffect(() => {
    wanted.current = world;
    redraw.current?.();
  }, [world]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const reduced = reducedMotion();
    const background = new Background(canvas, light || matchMedia('(pointer: coarse)').matches, [wanted.current]);
    const off = new AbortController();
    const pointer: [number, number] = [0, 0];
    const mouse: [number, number] = [0, 0];
    let from = wanted.current;
    let to = from;
    let mix = 0;
    let kick = 0;
    let time = 0;
    let last = performance.now();
    let raf = 0;

    const draw = () => background.draw({
      T: reduced ? STILL_T : time, TR: reduced ? STILL_T : time, F: mix * mix * (3 - 2 * mix), WA: from, WB: to,
      V: kick * 2, B: kick * .6, BT: (time * BPM) / 60, Y: 0, M: mouse,
    });

    const frame = (now: number) => {
      const elapsed = Math.max(0, (now - last) / 1000);
      const dt = Math.min(MAX_FRAME_S, elapsed);
      last = now;
      time += dt;
      kick *= .04 ** dt;
      mouse.forEach((m, i) => { mouse[i] = m + (pointer[i] - m) * .05; });
      if (from === to && wanted.current !== from) to = wanted.current;
      // The next world comes in only once it is compiled
      if (from !== to && background.has(to)) {
        mix = Math.min(1, mix + dt / TRANSITION_S);
        if (mix === 1) {
          from = to;
          mix = 0;
        }
      }
      draw();
      background.adapt(elapsed < 1 ? elapsed : 0);
      raf = requestAnimationFrame(frame);
    };

    if (reduced) {
      // One picture per screen, as soon as its world is compiled
      const still = () => {
        cancelAnimationFrame(raf);
        from = to = wanted.current;
        if (background.has(from)) draw();
        else raf = requestAnimationFrame(still);
      };
      redraw.current = still;
      addEventListener('resize', still, { signal: off.signal });
      still();
    } else {
      const listen = (type: 'pointermove' | 'pointerdown', fn: (e: PointerEvent) => void) =>
        addEventListener(type, fn, { signal: off.signal, passive: true });
      listen('pointermove', (e) => {
        const r = canvas.getBoundingClientRect();
        pointer[0] = (e.clientX - r.left) / r.width - .5;
        pointer[1] = .5 - (e.clientY - r.top) / r.height;
      });
      listen('pointerdown', () => { kick = 1; });
      raf = requestAnimationFrame(frame);
    }

    return () => {
      redraw.current = null;
      off.abort();
      cancelAnimationFrame(raf);
      background.dispose();
    };
  }, [light]);

  return <canvas ref={ref} className={`world ${className}`} aria-hidden="true" />;
}
