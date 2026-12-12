// "BP" made of dots, our own mark (not the festival's logo). On hover the dots run away from the mouse and dance into
// BEACH, PLEASE!, then a sunset; a click blows them up. Leaving brings the two letters back.
import { memo, useEffect, useRef } from 'react';
import { buzz } from './buzz';
import { INKS, logoShapes, type Shape } from './logoShapes';
import { reducedMotion } from './reducedMotion';
import './BpLogo.css';

const MAX_FRAME_S = .032;
const SHAPE_MS = 1400;
/** How far around the mouse dots are pushed, as a share of the height. */
const REACH = .24;
const COLORS = INKS.map((ink) => `rgb(${ink.join(',')})`);

type Particle = { x: number; y: number; vx: number; vy: number; seed: number };
type Props = {
  /** large: the login and home pages. small: headers and menus. */
  size?: 'large' | 'small';
  label?: string;
  onClick?: () => void;
  className?: string;
};

export const BpLogo = memo(function BpLogo({ size = 'small', label = 'BP', onClick, className = '' }: Props) {
  const button = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = button.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!el || !canvas || !ctx) return;
    const reduced = reducedMotion();
    const count = size === 'large' ? 700 : 420;
    const off = new AbortController();
    let shapes: Shape[] = [];
    let parts: Particle[] = [];
    let W = 0;
    let Hpx = 0;
    let index = 0;
    let playing = false;
    let until = Infinity;
    let switchAt = 0;
    let pitch = 0;
    let mouse: { x: number; y: number } | null = null;
    let last = 0;
    let raf = 0;

    const paint = (now: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const { dots } = shapes[index];
      const radius = Math.max(.6, pitch * Hpx * .43);
      COLORS.forEach((color, c) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        parts.forEach((p, i) => {
          if (dots[i % dots.length].color !== c) return;
          const r = radius * (playing ? 1 + .12 * Math.sin(now / 130 + p.seed * 6.3) : 1);
          ctx.moveTo(p.x + r, p.y);
          ctx.arc(p.x, p.y, r, 0, 2 * Math.PI);
        });
        ctx.fill();
      });
    };

    const frame = (now: number) => {
      const dt = Math.min(MAX_FRAME_S, Math.max(0, (now - last) / 1000));
      last = now;
      if (playing && now > until) stop();
      if (playing && now > switchAt) {
        switchAt = now + SHAPE_MS;
        index = (index % (shapes.length - 1)) + 1;
      }
      const shape = shapes[index];
      pitch += (shape.pitch - pitch) * (1 - .002 ** dt);
      let energy = 0;
      parts.forEach((p, i) => {
        const dot = shape.dots[i % shape.dots.length];
        const wave = playing ? Math.sin(dot.x * 9 - now / 160) * .02 * Hpx : 0;
        const dx = dot.x * W - p.x;
        const dy = dot.y * Hpx + wave - p.y;
        // Not all at the same speed: the shape is drawn from loose dots, not moved as a block
        const pull = 130 + p.seed * 130;
        p.vx += dx * pull * dt;
        p.vy += dy * pull * dt;
        if (mouse) {
          const mx = p.x - mouse.x;
          const my = p.y - mouse.y;
          const far = Math.hypot(mx, my) || 1;
          const reach = REACH * Hpx;
          if (far < reach) {
            const push = (1 - far / reach) * Hpx * 60 * dt;
            p.vx += (mx / far) * push;
            p.vy += (my / far) * push;
          }
        }
        const drag = 1e-7 ** dt;
        p.vx *= drag;
        p.vy *= drag;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        energy = Math.max(energy, Math.abs(dx) + Math.abs(dy) + (Math.abs(p.vx) + Math.abs(p.vy)) * .05);
      });
      paint(now);
      // Everyone is home: nothing to draw until the next hover
      raf = playing || energy > .3 ? requestAnimationFrame(frame) : 0;
    };

    const wake = () => {
      if (raf || !shapes.length) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const burst = (x: number, y: number, power: number) => parts.forEach((p) => {
      const angle = Math.atan2(p.y - y, p.x - x) + (p.seed - .5);
      const speed = Hpx * power * (.4 + p.seed);
      p.vx += Math.cos(angle) * speed;
      p.vy += Math.sin(angle) * speed;
    });
    const play = (ms = Infinity) => {
      if (reduced || !shapes.length) return;
      until = performance.now() + ms;
      if (!playing) {
        playing = true;
        switchAt = 0;
      }
      wake();
    };
    function stop() {
      playing = false;
      mouse = null;
      index = 0;
      wake();
    }

    const setUp = () => {
      const box = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      // The size before any transform of the parents, like an entrance animation
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height || !box.width) return;
      const first = !parts.length;
      canvas.width = W = Math.round(width * dpr);
      canvas.height = Hpx = Math.round(height * dpr);
      shapes = logoShapes(W / Hpx, count);
      if (shapes.some((s) => !s.dots.length)) {
        shapes = [];
        return;
      }
      index = playing ? index : 0;
      const { dots } = shapes[0];
      pitch = shapes[0].pitch;
      parts = Array.from({ length: count }, (_, i) => {
        const home = dots[i % dots.length];
        const seed = (i * .61803) % 1;
        // The first time, they rain in
        return first && !reduced
          ? { x: home.x * W + (seed - .5) * W * .5, y: -Hpx * (.2 + seed * 1.6), vx: 0, vy: 0, seed }
          : { x: home.x * W, y: home.y * Hpx, vx: 0, vy: 0, seed };
      });
      if (reduced) paint(0);
      else wake();
    };

    const at = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * Hpx };
    };
    const on = <K extends keyof HTMLElementEventMap>(type: K, fn: (e: HTMLElementEventMap[K]) => void) =>
      el.addEventListener(type, fn, { signal: off.signal });
    on('pointerenter', (e) => { if (e.pointerType === 'mouse') play(); });
    on('pointermove', (e) => { if (e.pointerType === 'mouse') mouse = at(e); });
    on('pointerleave', (e) => { if (e.pointerType === 'mouse') stop(); });
    on('focus', () => { if (el.matches(':focus-visible')) play(); });
    on('blur', stop);
    on('pointerdown', (e) => {
      if (reduced) return;
      const { x, y } = at(e);
      burst(x, y, 26);
      buzz(12);
      // A finger can't hover: a tap plays every shape once
      if (e.pointerType === 'mouse') wake();
      else play(SHAPE_MS * (shapes.length - 1));
    });

    const resized = new ResizeObserver(setUp);
    document.fonts.load('100px Anton', 'BP').catch(() => []).then(() => {
      if (!off.signal.aborted) resized.observe(canvas);
    });
    return () => {
      off.abort();
      resized.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [size]);

  return (
    <button ref={button} type="button" className={`bp-logo ${size} ${className}`} aria-label={label} onClick={onClick}>
      <canvas ref={canvasRef} aria-hidden="true" />
    </button>
  );
});
