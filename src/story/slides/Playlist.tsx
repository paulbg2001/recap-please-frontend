// from prototype: .s-play, vinyl, enter.play, leave.play, vinylScratch
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import type { SlideProps } from '../../types';
import { Button } from '../../ui/Button';
import { Display } from '../../ui/Display';
import { Kicker } from '../../ui/Kicker';
import { reducedMotion } from '../../ui/reducedMotion';
import { toast } from '../../ui/toastStore';
import { topArtists } from '../recapViews';
import './Playlist.css';

/** Degrees per frame the record settles back to. */
const CRUISE = .6;
const TRACKS = 5;

export function Playlist({ recap, active }: SlideProps) {
  const [saved, setSaved] = useState(false);
  const vinyl = useRef<HTMLDivElement>(null);
  const spin = useRef({ angle: 0, speed: CRUISE, finger: null as number | null });

  const turn = (degrees: number) => {
    spin.current.angle += degrees;
    if (vinyl.current) vinyl.current.style.transform = `rotate(${spin.current.angle}deg)`;
  };

  useEffect(() => {
    if (!active || reducedMotion()) return;
    let raf = requestAnimationFrame(function step() {
      const s = spin.current;
      if (s.finger === null) {
        s.speed += (CRUISE - s.speed) * .03;
        turn(s.speed);
      }
      raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [active]);

  /** Angle of the finger around the record's center, in degrees. */
  const angleOf = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI;
  };

  function down(e: PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    spin.current.finger = angleOf(e);
  }

  function move(e: PointerEvent<HTMLDivElement>) {
    const s = spin.current;
    if (s.finger === null) return;
    const angle = angleOf(e);
    const delta = ((angle - s.finger + 540) % 360) - 180;
    s.finger = angle;
    s.speed = delta;
    turn(delta);
  }

  const up = () => void (spin.current.finger = null);

  // the real playlist comes with C2 (src/spotify)
  function save() {
    setSaved(true);
    toast('Playlist saved');
  }

  return (
    <div className="s-play">
      <Kicker className="rise">Your festival, as a playlist</Kicker>
      <Display as="h2" className="rise [--d:.1s]">Replay <span className="text-green">mode</span></Display>
      <div ref={vinyl} className="vinyl" data-interactive onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <div className="label">BP<br />{recap.festival.year}</div>
      </div>
      <ul className="tracks">
        {topArtists(recap, TRACKS).map(({ artist, stage, night }, i) => (
          <li key={artist} className="rise" style={{ '--d': `${.35 + i * .1}s` } as CSSProperties}>
            <span>{String(i + 1).padStart(2, '0')}</span>
            <div>{artist}<small>{stage} · Night {night}</small></div>
          </li>
        ))}
      </ul>
      <Button interactive className="rise [--d:.9s]" onClick={save}>{saved ? 'Saved to Spotify ✓' : 'Save to Spotify'}</Button>
    </div>
  );
}
