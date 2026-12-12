import { useState } from 'react';
import type { Heatmap } from '../types';
import { formatCount, maxOf, percentOf } from './stats';

/** From almost-black green to the accent: #0c140c → #00ff00, by share of the busiest cell. */
const cellColor = (value: number, max: number) =>
  `color-mix(in srgb, var(--color-green) ${percentOf(value, max)}%, #0c140c)`;

export function HeatmapGrid({ heatmap }: { heatmap: Heatmap }) {
  const [hover, setHover] = useState<string | null>(null);
  const max = maxOf(heatmap.values);
  const cols = heatmap.times.length;

  const describe = (s: number, t: number) => {
    const v = heatmap.values[s]?.[t];
    return `${heatmap.stages[s]} · ${heatmap.times[t]} — ${v == null ? 'fewer than 10 fans' : `${formatCount(v)} fans`}`;
  };

  return (
    <section className="admin-card" aria-label="Heatmap, hour by stage">
      <div className="flex items-baseline justify-between gap-4">
        <p className="admin-kicker">When and where the crowd was</p>
        <p className="min-h-[1.4em] truncate text-[.85em] font-semibold text-ink" aria-live="polite">{hover ?? 'Hover a cell'}</p>
      </div>
      <div className="mt-5 grid items-center gap-x-3 gap-y-1.5" style={{ gridTemplateColumns: 'max-content minmax(0, 1fr)' }}>
        {heatmap.stages.map((stage, s) => (
          <div key={stage} className="contents">
            <span className="text-[.85em] font-bold">{stage.replace(/ Stage$/, '')}</span>
            <div className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
              {heatmap.times.map((time, t) => {
                const v = heatmap.values[s]?.[t];
                const label = describe(s, t);
                return (
                  <span
                    key={time}
                    className={`admin-cell ${v == null ? 'hidden' : ''}`}
                    style={v == null ? undefined : { background: cellColor(v, max) }}
                    title={label}
                    onMouseEnter={() => setHover(label)}
                    onMouseLeave={() => setHover(null)}
                  />
                );
              })}
            </div>
          </div>
        ))}
        <span />
        <div className="grid gap-[3px] text-[.7em] text-mute" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {heatmap.times.map((time, t) => <span key={time}>{t % 4 === 0 ? time : ''}</span>)}
        </div>
      </div>
      <p className="mt-4 text-[.75em] text-mute">30-minute slots · hatched: fewer than 10 fans, hidden for privacy</p>
    </section>
  );
}
