// from prototype: .s-persona, enter.persona, scratchAndTilt
import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import type { SlideProps } from '../../types';
import { buzz } from '../../ui/buzz';
import { confetti } from '../../ui/confetti';
import { Display } from '../../ui/Display';
import { Kicker } from '../../ui/Kicker';
import './Persona.css';

/** Scratch line width, in CSS px. */
const BRUSH = 56;
/** Share of the foil that has to be gone before the card opens by itself. */
const REVEAL_AT = .5;

/** The grey foil with "SCRATCH ME", at device resolution. */
function paintFoil(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;
  const w = canvas.offsetWidth;
  const h = canvas.offsetHeight;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.scale(dpr, dpr);
  const gradient = ctx.createLinearGradient(0, 0, w, h);
  gradient.addColorStop(0, '#1b1f1b');
  gradient.addColorStop(.5, '#3a403a');
  gradient.addColorStop(1, '#141714');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) {
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * .08})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }
  ctx.fillStyle = '#00ff00';
  ctx.font = `${w * .13}px Anton, Impact, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('SCRATCH', w / 2, h / 2 - w * .02);
  ctx.fillText('ME', w / 2, h / 2 + w * .12);
  ctx.globalCompositeOperation = 'destination-out';
}

/** Samples every 40th pixel's alpha. */
function clearedRatio(canvas: HTMLCanvasElement): number {
  const data = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
  let clear = 0;
  let total = 0;
  for (let i = 3; i < data.length; i += 4 * 40) {
    total++;
    if (data[i] === 0) clear++;
  }
  return total ? clear / total : 0;
}

export function Persona({ recap }: SlideProps) {
  const { name, line } = recap.persona;
  const words = name.split(' ');
  const last = words.pop();
  const long = name.split(' ').some((word) => word.length > 7);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scratch = useRef({ last: null as { x: number; y: number } | null, moves: 0, touched: false });
  const [revealed, setRevealed] = useState(false);

  // before the first paint, so the answer never flashes
  useLayoutEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let cancelled = false;
    paintFoil(el);
    void document.fonts.load('32px Anton').then(() => {
      if (!cancelled && !scratch.current.touched) paintFoil(el);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const point = (e: PointerEvent) => ({ x: e.nativeEvent.offsetX, y: e.nativeEvent.offsetY });

  function start(e: PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    scratch.current.last = point(e);
    scratch.current.touched = true;
  }

  function move(e: PointerEvent<HTMLCanvasElement>) {
    const from = scratch.current.last;
    const ctx = e.currentTarget.getContext('2d');
    if (!from || !ctx || revealed) return;
    const to = point(e);
    ctx.lineCap = 'round';
    ctx.lineWidth = BRUSH;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
    scratch.current.last = to;
    if (++scratch.current.moves % 8 !== 0 || clearedRatio(e.currentTarget) <= REVEAL_AT) return;
    setRevealed(true);
    buzz([20, 30, 20]);
    const card = e.currentTarget.parentElement!.getBoundingClientRect();
    const frame = e.currentTarget.closest('[data-app-frame]')?.getBoundingClientRect();
    if (frame) confetti(card.left - frame.left + card.width / 2, card.top - frame.top + card.height / 3, 160);
  }

  const stop = () => void (scratch.current.last = null);

  function tilt(e: PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    const { style } = e.currentTarget;
    style.setProperty('--ry', `${(x - .5) * 24}deg`);
    style.setProperty('--rx', `${(.5 - y) * 24}deg`);
    style.setProperty('--mx', `${x * 100}%`);
    style.setProperty('--my', `${y * 100}%`);
  }

  function level(e: PointerEvent<HTMLDivElement>) {
    e.currentTarget.style.setProperty('--rx', '0deg');
    e.currentTarget.style.setProperty('--ry', '0deg');
  }

  return (
    <div className="s-persona">
      <Kicker className="rise">Your festival type</Kicker>
      <p className="sub rise [--d:.1s]">Scratch the card.</p>
      <div className="cardwrap">
        <div className="holo" data-interactive onPointerMove={tilt} onPointerLeave={level}>
          <div className="inner">
            <div className="moon" />
            <div>
              <Display className={long ? 'name long' : 'name'}>
                {words.join(' ')} <span className="text-green">{last}</span>
              </Display>
              <p>{line}</p>
            </div>
          </div>
          <div className="shine" />
          <canvas
            ref={canvas}
            className={revealed ? 'gone' : ''}
            aria-hidden="true"
            onPointerDown={start}
            onPointerMove={move}
            onPointerUp={stop}
            onPointerCancel={stop}
          />
        </div>
      </div>
    </div>
  );
}
