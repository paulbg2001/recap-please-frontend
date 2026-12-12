// Screen 2. from prototype: #loading, runLoading, flyTile. Photos fly onto the festival map as soon as each one is read.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { plural } from '../lib/format';
import type { PhotoPoint, Shot } from '../types';
import { PICKER_ACCEPT } from './pickPhotos';
import { mapLimit, readShot } from './readShot';
import { mark, reportTiming } from './timing';
import './Loading.css';

/** More tiles than this only crowd the map; the rest are still read. */
const MAX_TILES = 36;
/** Photos read at once: enough to keep the phone busy without blocking the UI. */
const READ_LIMIT = 6;
/** Fake tiles in demo mode, when there are no photos. */
const DEMO_TILES = 36;
const STATUS_MS = 550;
const FLIGHT_MS = 950;

/** Pins in the SVG's viewBox (100 × 177.8): MAIN, BEACH, CLUB. */
const PINS: [number, number][] = [[28, 70], [68, 96], [44, 108]];
const VIEW_H = 177.8;

type LoadingProps = {
  /** Empty: demo mode, with fake tiles. */
  files: File[];
  /** The match or the recap is back (C3). Until then the screen waits on its last line. */
  ready: boolean;
  /** Sets found, for the last line; null when the backend could not tell yet. */
  sets: number | null;
  /** All photos read: C3 sends the points while the animation finishes. Shots keep the order of `files`. */
  onRead: (points: PhotoPoint[], shots: Shot[]) => void;
  onDone: () => void;
};

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function Loading({ files, ready, sets, onRead, onDone }: LoadingProps) {
  const screenRef = useRef<HTMLElement>(null);
  const tilesRef = useRef<HTMLDivElement>(null);
  const pinsRef = useRef<SVGSVGElement>(null);
  const shotsRef = useRef<Shot[]>([]);
  const [count, setCount] = useState(0);
  const [step, setStep] = useState(0);
  const [landed, setLanded] = useState(false);
  const [seen, setSeen] = useState<{ gps: number; latest: string | null }>({ gps: 0, latest: null });

  const demo = files.length === 0;
  const photoCount = demo ? DEMO_TILES : files.length;

  // Read every photo, fly the first MAX_TILES, then wait for the recap
  useEffect(() => {
    let cancelled = false;
    const screen = screenRef.current;
    const tilesEl = tilesRef.current;
    if (!screen || !tilesEl) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const W = screen.clientWidth;
    const H = screen.clientHeight;
    const gap = Math.min(65, 1500 / Math.min(photoCount, MAX_TILES));
    const flights: Promise<void>[] = [];
    let nextSlot = 0;

    const hitPin = (pin: number) => {
      const g = pinsRef.current?.querySelector(`[data-pin="${pin}"]`);
      if (!g) return;
      g.classList.remove('hit');
      void g.getBoundingClientRect();   // restart the ring animation
      g.classList.add('hit');
    };

    const launch = (shot: Shot | null, i: number) => {
      const now = performance.now();
      nextSlot = Math.max(nextSlot, now);
      const delay = reduced ? 0 : nextSlot - now;
      nextSlot += gap;
      flights.push(flyTile(tilesEl, shot, i, delay, W, H, reduced).then(() => {
        if (cancelled) return;
        setCount((c) => c + 1);
        hitPin(i % PINS.length);
      }));
    };

    (async () => {
      if (demo) {
        for (let i = 0; i < DEMO_TILES; i++) launch(null, i);
      } else {
        const points: PhotoPoint[] = [];
        const shots: Shot[] = [];
        await mapLimit(files, READ_LIMIT, async (file, i) => {
          const read = await readShot(file, `p${i}`);
          if (cancelled) return;
          points[i] = read.point;
          shots[i] = read.shot;
          const { lat, takenAt } = read.point;
          setSeen((s) => ({
            gps: s.gps + (lat != null ? 1 : 0),
            latest: takenAt && (!s.latest || takenAt > s.latest) ? takenAt : s.latest,
          }));
          mark('firstTile');
          if (i < MAX_TILES) launch(read.shot, i);
        });
        if (cancelled) return;
        mark('allRead');
        shotsRef.current = shots;
        onRead(points, shots);
      }
      await Promise.all(flights);
      if (!cancelled) setLanded(true);
    })();

    return () => {
      cancelled = true;
      tilesEl.replaceChildren();
    };
    // Runs once per pick: files and the callbacks of that pick
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [files]);

  // Status lines while reading; they stop on the last one
  useEffect(() => {
    if (landed) return;
    const timer = setInterval(() => setStep((s) => s + 1), STATUS_MS);
    return () => clearInterval(timer);
  }, [landed]);

  // Finish when the photos have landed and the recap is back
  useEffect(() => {
    if (!landed || !ready) return;
    let cancelled = false;
    mark('done');
    reportTiming(files, shotsRef.current, PICKER_ACCEPT);
    wait(500).then(() => { if (!cancelled) onDone(); });
    return () => { cancelled = true; };
    // onDone and files belong to this pick
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [landed, ready]);

  const lines = statusLines(demo, photoCount, seen.gps, seen.latest);
  const status = landed && ready
    ? (sets ? <><b>{plural(sets, 'set')}</b> found. Here we go.</> : 'Here we go.')
    : lines[Math.min(step, lines.length - 1)];

  return (
    <section ref={screenRef} className="loading absolute inset-0 overflow-hidden">
      <div className="loading-scan" />
      <svg ref={pinsRef} className="absolute inset-0 h-full w-full" viewBox={`0 0 100 ${VIEW_H}`} preserveAspectRatio="none" aria-hidden="true">
        <path d="M-5 120 C 20 112, 35 128, 55 118 S 90 112, 105 120 L105 190 L-5 190 Z" fill="#04140a90" stroke="#00ff0080" strokeWidth=".3" />
        <path d="M0 40 H100 M0 60 H100 M0 80 H100 M0 100 H100 M20 0 V180 M40 0 V180 M60 0 V180 M80 0 V180" fill="none" stroke="#ffffff10" strokeWidth=".2" />
        {PINS.map(([x, y], i) => (
          <g key={i} className="loading-pin" data-pin={i}>
            <circle className="ring" cx={x} cy={y} r="4" />
            <circle className="ring late" cx={x} cy={y} r="4" />
            <circle className="halo" cx={x} cy={y} r="5" />
            <circle cx={x} cy={y} r="1.4" fill="#00ff00" />
            <text x={x + 3} y={y + 1} fill="#f4f4ef" fontSize="3" fontFamily="Geist" fontWeight="800">{['MAIN', 'BEACH', 'CLUB'][i]}</text>
          </g>
        ))}
      </svg>
      <div className="absolute inset-x-[7cqw] top-[9cqh] z-[3]">
        <p className="text-[3.4cqw] font-extrabold uppercase leading-[1.2] tracking-[.14em] text-mute">Reconstructing your festival</p>
        <div className="display mt-[3cqh] text-[30cqw] text-green tabular-nums [text-shadow:0_0_40px_#00ff0060]">
          {landed ? photoCount : count}
        </div>
        <p className="loading-status mt-[1.5cqh] min-h-[5cqh] text-[3.6cqw] font-bold leading-[1.3] text-ink" aria-live="polite">{status}</p>
      </div>
      <div ref={tilesRef} />
    </section>
  );
}

function statusLines(demo: boolean, photos: number, gps: number, latest: string | null): ReactNode[] {
  // Demo mode matches mockRecap; with real photos, only what we actually know so far
  if (demo) {
    return [
      'Reading timestamps…',
      <>Reading GPS from <b>{photos}</b> photos…</>,
      <>Found you at <b>Main Stage</b></>,
      'Matching sets to the program…',
      <>Night 3, <b>05:12</b>. Really?</>,
      'Building your recap…',
    ];
  }
  const clock = latest?.slice(11, 16);
  const lateNight = clock != null && clock < '08:00';
  return [
    'Reading timestamps…',
    <>Reading GPS from <b>{photos}</b> shots…</>,
    ...(gps > 0 ? [<>Pinned <b>{gps}</b> on the festival map</>] : []),
    'Matching sets to the program…',
    ...(lateNight ? [<>Last shot at <b>{clock}</b>. Really?</>] : []),
    'Building your recap…',
  ];
}

/** 42 → "0:42", 185 → "3:05": the length on a video tile. */
function clipLength(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

// from prototype: flyTile
function flyTile(tilesEl: HTMLElement, shot: Shot | null, i: number, delay: number, W: number, H: number, reduced: boolean): Promise<void> {
  const t = document.createElement('div');
  t.className = 'loading-tile';
  if (shot?.url) {
    t.classList.add('photo');
    const img = document.createElement('b');
    img.className = 'ti' + (shot.rotate % 180 ? ' sideways' : '');
    img.style.backgroundImage = `url(${shot.url})`;
    img.style.setProperty('--rot', `${shot.rotate}deg`);
    const label = document.createElement('span');
    label.textContent = shot.time ?? '';
    t.append(img, label);
    if (shot.video) {
      t.classList.add('video');
      const play = document.createElement('i');
      play.textContent = shot.durationSeconds ? `▶ ${clipLength(shot.durationSeconds)}` : '▶';
      t.append(play);
    }
  } else {
    // Demo tiles: festival-light gradients with a plausible late-night time
    const hue = [120, 300, 30, 190, 90][i % 5];
    t.style.background = `radial-gradient(circle at ${rand(20, 80)}% ${rand(10, 50)}%, hsl(${hue} 100% 60% / .9), transparent 45%), radial-gradient(circle at ${rand(20, 80)}% 90%, hsl(${(hue + 120) % 360} 90% 40%), #050505 70%)`;
    t.textContent = shot?.time ?? `${String((21 + Math.floor(i / 6) % 4) % 24).padStart(2, '0')}:${String(Math.floor(rand(0, 59))).padStart(2, '0')}`;
  }
  tilesEl.append(t);

  const [px, py] = PINS[i % PINS.length];
  const fromX = rand(-10, W - 40);
  const fromY = H + rand(20, 200);
  const toX = px / 100 * W - t.offsetWidth / 2 + rand(-12, 12);
  const toY = py / VIEW_H * H - t.offsetHeight / 2 + rand(-12, 12);
  const anim = t.animate([
    { transform: `translate(${fromX}px, ${fromY}px) rotate(${rand(-30, 30)}deg) scale(1)` },
    { transform: `translate(${(fromX + toX) / 2 + rand(-60, 60)}px, ${H * .45}px) rotate(${rand(-15, 15)}deg) scale(1.15)`, offset: .55 },
    { transform: `translate(${toX}px, ${toY}px) rotate(0deg) scale(.08)`, opacity: .2 },
  ], { duration: reduced ? 1 : FLIGHT_MS, delay, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'both' });

  return anim.finished.then(() => t.remove(), () => t.remove());
}
