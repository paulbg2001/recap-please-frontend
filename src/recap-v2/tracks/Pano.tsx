// Track 08: the concert in 360°. Film360 shows the organizer's footage; without it the shader's stage stands in, and
// the card says which of the two is on screen.
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { formatClock } from '../../lib/format';
import { wrap } from '../engine/LookAround';
import { useStory, type WidgetProps } from '../story';

const DEGREES = 180 / Math.PI;
/** A drag across the whole width turns this far. */
const DRAG_ANGLE = Math.PI * 1.2;
const KEY_STEP = .3;

export function PanoWidget({ active }: WidgetProps) {
  const { data: { mainStage360: moment }, look, filmed } = useStory();
  const [full, setFull] = useState(look.full);
  const [used, setUsed] = useState(false);
  const slider = useRef<HTMLInputElement>(null);
  const drag = useRef<{ x: number; from: number } | null>(null);

  /** The slider follows the view, without a render for every step of a drag. */
  const look2 = (angle: number) => {
    look.lookAt(angle);
    if (slider.current) slider.current.value = String(Math.round(wrap(look.target) * DEGREES));
    setUsed(true);
  };

  useEffect(() => {
    if (!active) return;
    const key = (e: KeyboardEvent) => {
      if (document.activeElement === slider.current) return;
      if (e.key === 'ArrowLeft') look2(look.target - KEY_STEP);
      if (e.key === 'ArrowRight') look2(look.target + KEY_STEP);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  if (!moment) return null;

  function down(e: PointerEvent<HTMLDivElement>) {
    if ((e.target as Element).closest('button, input')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, from: look.target };
    setUsed(true);
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    if (drag.current) look2(drag.current.from - ((e.clientX - drag.current.x) / e.currentTarget.clientWidth) * DRAG_ANGLE);
  }
  const up = () => { drag.current = null; };

  function mode(next: boolean) {
    look.setFull(next);
    setFull(next);
  }

  return (
    <div className={`v-pano ${used ? 'v-used' : ''}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <div className="v-live"><i />{filmed ? `FILMED · ${moment.artist}` : `REPLAY · ${formatClock(moment.at)}`}</div>
      <div className="v-hint" aria-hidden="true"><span>←</span> drag to look around <span>→</span></div>
      <div className="v-pctl v-glass">
        <div className="v-mode" role="group" aria-label="View mode">
          {[false, true].map((f) => (
            <button key={String(f)} type="button" aria-pressed={full === f} onClick={() => mode(f)}>{f ? '360°' : '180°'}</button>
          ))}
        </div>
        <label className="v-sl">
          <input
            ref={slider} type="range" min={full ? -180 : -90} max={full ? 180 : 90} step={1} defaultValue={0} aria-label="Look around"
            onInput={(e) => { look.turnTo(Number(e.currentTarget.value) / DEGREES); setUsed(true); }}
          />
        </label>
        <small>{filmed ? 'Filmed at the festival' : 'Drawn, not filmed'} · Night {moment.night}</small>
      </div>
    </div>
  );
}
