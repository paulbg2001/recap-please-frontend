import { useMemo, useState } from 'react';
import type { Heatmap } from '../types';
import './charts.css';
import { clockOf, heatmapNights, pickNight } from './heatmapNights';
import { NightTabs } from './NightTabs';
import { formatCount, maxOf, percentOf } from './stats';

/** From almost-black green to the accent: #0c140c → #00ff00, by share of the busiest cell. */
const cellColor = (value: number, max: number) =>
  `color-mix(in srgb, var(--color-green) ${percentOf(value, max)}%, #0c140c)`;

/** One festival night at a time: the program covers days too, which would make hundreds of hairline columns. */
export function HeatmapGrid({ heatmap, picked, onPick }: { heatmap: Heatmap; picked: string | null; onPick: (night: string) => void }) {
  const [hover, setHover] = useState<{ s: number; t: number } | null>(null);
  const nights = useMemo(() => heatmapNights(heatmap), [heatmap]);
  const night = pickNight(nights, picked);
  // The same color scale for every night, so they compare
  const max = maxOf(heatmap.values);

  if (!night) {
    return (
      <section className="admin-card" aria-label="Heatmap, hour by stage">
        <p className="admin-kicker">When and where the crowd was</p>
        <p className="mt-4 text-mute">No crowd to show yet: it fills in as fans make their recaps.</p>
      </section>
    );
  }

  const cols = night.times.length;
  // A label on every full hour, every other one when the night is long
  const labelEvery = cols > 24 ? 4 : 2;
  const describe = (s: number, t: number) => {
    const v = night.values[s]?.[t];
    return `${heatmap.stages[s].replace(/ Stage$/, '')} · ${night.night} ${clockOf(night.times[t])} — ${v == null ? 'fewer than 10 fans' : `${formatCount(v)} fans`}`;
  };

  return (
    <section className="admin-card min-w-0" aria-label="Heatmap, hour by stage">
      <div className="flex items-baseline justify-between gap-4">
        <p className="admin-kicker">When and where the crowd was</p>
        <p className="min-h-[1.4em] min-w-0 truncate text-[.85em] font-semibold text-ink" aria-live="polite">{hover ? describe(hover.s, hover.t) : 'Hover a cell'}</p>
      </div>
      <NightTabs nights={nights} night={night} onPick={onPick} />
      <div key={night.night} className={`heat ${hover ? 'hovering' : ''} mt-5 grid items-center gap-x-3 gap-y-1.5`} style={{ gridTemplateColumns: 'max-content minmax(0, 1fr)' }}>
        {heatmap.stages.map((stage, s) => (
          <div key={stage} className="contents">
            <span className={`heat-name text-[.85em] font-bold ${hover?.s === s ? 'on' : ''}`}>{stage.replace(/ Stage$/, '')}</span>
            <div className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
              {night.times.map((time, t) => {
                const v = night.values[s]?.[t];
                const label = describe(s, t);
                return (
                  <span
                    key={time}
                    className={`admin-cell ${v == null ? 'masked' : ''} ${hover?.s === s || hover?.t === t ? 'lit' : ''}`}
                    style={{ ['--i' as string]: s * 3 + t, background: v == null ? undefined : cellColor(v, max) }}
                    title={label}
                    onMouseEnter={() => setHover({ s, t })}
                    onMouseLeave={() => setHover(null)}
                  />
                );
              })}
            </div>
          </div>
        ))}
        <span />
        <div className="relative h-[1.3em] text-[.7em] text-mute">
          {night.times.map((time, t) => (hover?.t === t || (t % labelEvery === 0 && (!hover || Math.abs(hover.t - t) > 2))
            ? <span key={time} className={`heat-time absolute top-0 ${hover?.t === t ? 'on' : ''}`} style={{ left: `${(t / cols) * 100}%` }}>{clockOf(time)}</span>
            : null))}
        </div>
      </div>
      <p className="mt-4 text-[.75em] text-mute">30-minute slots · hatched: fewer than 10 fans, hidden for privacy</p>
    </section>
  );
}
