// from prototype: .s-peak, enter.peak, layoutStack
import { useEffect, useState } from 'react';
import { formatClock } from '../../lib/format';
import { photoSrc } from '../../share/posterFacts';
import type { Shot, SlideProps } from '../../types';
import { Display } from '../../ui/Display';
import { Kicker } from '../../ui/Kicker';
import { nightOf, peakShots } from '../recapViews';
import './Peak.css';

const STACK = 7;
const HUES = [120, 300, 40, 180, 90, 330, 60];
/** Tilt of each photo while it waits below the screen. */
const START_TILTS = [-14, 9, -6, 18, -19, 4, 12];
/** ms until the stack rises: just after the flash starts. */
const RISE_DELAY = 1000;

/** A made-up night shot, for when there is no photo. */
function gradient(i: number): string {
  const hue = HUES[i];
  return `radial-gradient(circle at ${20 + ((i * 37) % 60)}% ${10 + ((i * 17) % 30)}%, hsl(${hue} 100% 65%), transparent 35%),`
    + 'radial-gradient(ellipse at 50% 120%, #000 30%, transparent 60%),'
    + `linear-gradient(hsl(${(hue + 160) % 360} 70% 25%), #050505)`;
}

function Picture({ shot, index }: { shot: Shot | undefined; index: number }) {
  const upright = photoSrc(shot);
  // a sideways EXIF thumbnail is rotated here
  const src = upright ?? shot?.url ?? null;
  const turn = upright ? 0 : (shot?.rotate ?? 0);
  return (
    <div className="pic">
      <div
        className={turn === 90 || turn === -90 ? 'img sideways' : 'img'}
        style={{ background: src ? `url("${src}") center / cover` : gradient(index), rotate: `${turn}deg` }}
      />
    </div>
  );
}

export function Peak({ recap, shots, active }: SlideProps) {
  const { at, photos, stage } = recap.peak;
  const picks = shots.length ? peakShots(shots, at, STACK) : Array.from({ length: STACK }, () => undefined);
  const count = picks.length;
  // how many times the top photo has been sent to the bottom
  const [shuffles, setShuffles] = useState(0);
  const [risen, setRisen] = useState(false);

  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => setRisen(true), RISE_DELAY);
    return () => clearTimeout(timer);
  }, [active]);

  return (
    <div className="s-peak">
      <div className="flash" />
      <Kicker className="rise">Peak moment · Night {nightOf(recap, at)} · {formatClock(at)}</Kicker>
      <Display as="h2" className="rise [--d:.1s]">{photos} {photos === 1 ? 'shot' : 'shots'}</Display>
      <p className="sub rise [--d:.3s]">in 5 minutes{stage && `, at ${stage}`}. Something happened there. Tap the stack.</p>
      <button type="button" className="stack" aria-label="Shuffle the shots" data-interactive
        onClick={() => setShuffles((n) => n + 1)}>
        {picks.map((shot, i) => {
          // 0 is the bottom of the pile
          const position = (i + shuffles) % count;
          const spread = position - (count - 1) / 2;
          return (
            <div
              key={shot?.id ?? i}
              className="photo"
              style={{
                zIndex: position,
                transform: risen
                  ? `translate(${spread * 4}cqw, ${Math.abs(spread) * 1.2}cqw) rotate(${spread * 5}deg)`
                  : `translate(0, 80cqh) rotate(${START_TILTS[i]}deg)`,
              }}
            >
              <Picture shot={shot} index={i} />
              <em>{shot ? shot.time : formatClock(at)}</em>
            </div>
          );
        })}
      </button>
    </div>
  );
}
