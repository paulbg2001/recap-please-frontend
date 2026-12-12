// from prototype: confetti, drawConfetti
import { reducedMotion } from './reducedMotion';

type Part = { x: number; y: number; vx: number; vy: number; r: number; vr: number; w: number; h: number; c: string; life: number };

const COLORS = ['#00ff00', '#56ff50', '#f4f4ef', '#006100', '#111'];
const rand = (a: number, b: number) => a + Math.random() * (b - a);

let parts: Part[] = [];
let raf = 0;
let canvas: HTMLCanvasElement | null = null;

/** Burst of n pieces at (x, y), in CSS pixels from the top-left of the app frame. */
export function confetti(x: number, y: number, n: number) {
  const frame = document.querySelector<HTMLElement>('[data-app-frame]');
  if (!frame || reducedMotion()) return;
  if (!canvas || canvas.parentElement !== frame) {
    canvas = document.createElement('canvas');
    canvas.className = 'confetti';
    canvas.setAttribute('aria-hidden', 'true');
    frame.append(canvas);
  }
  const dpr = window.devicePixelRatio || 1;
  if (canvas.width !== Math.round(frame.clientWidth * dpr)) {
    canvas.width = Math.round(frame.clientWidth * dpr);
    canvas.height = Math.round(frame.clientHeight * dpr);
  }
  for (let i = 0; i < n; i++) {
    const a = rand(0, Math.PI * 2);
    const speed = rand(3, 13);
    parts.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 6, r: rand(0, 6.3), vr: rand(-.3, .3),
      w: rand(5, 11), h: rand(3, 7), c: COLORS[i % COLORS.length], life: rand(70, 120) });
  }
  if (!raf) raf = requestAnimationFrame(draw);
}

// rAF already stops while the tab is hidden
function draw() {
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) {
    raf = 0;
    return;
  }
  const dpr = window.devicePixelRatio || 1;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  parts = parts.filter((p) => p.life-- > 0);
  for (const p of parts) {
    p.vy += .32;
    p.vx *= .985;
    p.x += p.vx;
    p.y += p.vy;
    p.r += p.vr;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.r);
    ctx.globalAlpha = Math.min(1, p.life / 30);
    ctx.fillStyle = p.c;
    ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)));
    ctx.restore();
  }
  raf = parts.length ? requestAnimationFrame(draw) : 0;
}
