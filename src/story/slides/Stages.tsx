// from prototype: .s-stages, enter.stages, STAGE_SETS
import { useEffect, useState, type CSSProperties } from 'react';
import { getStages } from '../../api';
import { formatDuration } from '../../lib/format';
import type { SlideProps } from '../../types';
import { buzz } from '../../ui/buzz';
import { Display } from '../../ui/Display';
import { Kicker } from '../../ui/Kicker';
import { artistsAt, mapPositions, stageLabel, stagesByTime } from '../recapViews';
import './Stages.css';

/** Spots and bars that fit on the screen. */
const MAX_STAGES = 4;
/** Used until GET /api/stages answers (and if it never does). */
const FIXED_SPOTS = [{ x: 30, y: 34 }, { x: 72, y: 52 }, { x: 48, y: 70 }, { x: 70, y: 22 }];

export function Stages({ recap, active }: SlideProps) {
  const stages = stagesByTime(recap).slice(0, MAX_STAGES);
  const max = Math.max(stages[0]?.minutes ?? 0, 1);
  const [positions, setPositions] = useState<ReturnType<typeof mapPositions> | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [filled, setFilled] = useState(false);

  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => setFilled(true), 500);
    return () => clearTimeout(timer);
  }, [active]);

  useEffect(() => {
    let cancelled = false;
    getStages().then(
      (all) => { if (!cancelled) setPositions(mapPositions(all.filter((s) => s.type === 'STAGE'))); },
      () => { /* the fixed positions stay */ },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  // real positions only if every stage of this recap has one, never a mix
  const real = positions && stages.every((s) => positions.has(s.stage)) ? positions : null;

  return (
    <div className="s-stages">
      <Kicker className="rise">Your home base</Kicker>
      <Display as="h2" className={`rise [--d:.1s] ${recap.favoriteStage.length > 10 ? 'long' : ''}`}>
        {recap.favoriteStage} <span className="block text-green">loyalist</span>
      </Display>
      <div className="stagemap rise [--d:.25s]">
        <div className="sea" />
        {stages.map(({ stage, minutes }, i) => {
          const { x, y } = real?.get(stage) ?? FIXED_SPOTS[i];
          // never under the 11cqw touch target
          const size = `${Math.max(12, (30 * minutes) / max)}cqw`;
          return (
            <button
              key={stage}
              type="button"
              className={`spot ${selected === stage ? 'sel' : ''}`}
              style={{ left: `${x}%`, top: `${y}%`, width: size, height: size, animationDelay: `${i * .4}s` }}
              aria-pressed={selected === stage}
              data-interactive
              onClick={() => {
                setSelected(stage);
                buzz(10);
              }}
            >
              <b>{stageLabel(stage)} · {minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h`}</b>
            </button>
          );
        })}
        <div className="map-hint">Tap a stage</div>
        {selected && (
          <div className="stage-pop" key={selected} aria-live="polite">
            {artistsAt(recap, selected).map((artist, i) => (
              <span key={artist} style={{ '--d': `${i * .06}s` } as CSSProperties}>{artist}</span>
            ))}
          </div>
        )}
      </div>
      <div className="rows">
        {stages.map(({ stage, minutes }, i) => (
          <div key={stage} className="row rise" style={{ '--d': `${.4 + i * .1}s` } as CSSProperties}>
            <div className="lbl"><span>{stage}</span><span>{formatDuration(minutes)}</span></div>
            <div className="track"><div className="fill" style={{ width: filled ? `${(minutes / max) * 100}%` : 0 }} /></div>
          </div>
        ))}
      </div>
    </div>
  );
}
