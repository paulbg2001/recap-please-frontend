import { useMemo, useState } from 'react';
import type { Heatmap } from '../types';
import { clockOf, heatmapNights } from './heatmapNights';
import { formatCount, maxOf, percentOf } from './stats';

/** From almost-black green to the accent: #0c140c → #00ff00, by share of the busiest cell. */
const cellColor = (value: number, max: number) =>
  `color-mix(in srgb, var(--color-green) ${percentOf(value, max)}%, #0c140c)`;

/** One festival night at a time: the program covers days too, which would make hundreds of hairline columns. */
export function HeatmapGrid({ heatmap }: { heatmap: Heatmap }) {
  const [hover, setHover] = useState<string | null>(null);
  const nights = useMemo(() => heatmapNights(heatmap), [heatmap]);
  // The busiest night first, until the organizer picks another
  const busiest = nights.reduce((best, n, i) => (n.fans > (nights[best]?.fans ?? -1) ? i : best), 0);
  const [picked, setPicked] = useState<number | null>(null);
  const night = nights[picked ?? busiest];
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
        <p className="min-h-[1.4em] min-w-0 truncate text-[.85em] font-semibold text-ink" aria-live="polite">{hover ?? 'Hover a cell'}</p>
      </div>
      {nights.length > 1 && (
        <div className="admin-tabs mt-4" role="tablist" aria-label="Festival night">
          {nights.map((n, i) => (
            <button key={n.night} type="button" role="tab" aria-selected={n === night} className={n === night ? 'on' : ''}
              onClick={() => setPicked(i)}>{n.night}</button>
          ))}
        </div>
      )}
      <div className="mt-5 grid items-center gap-x-3 gap-y-1.5" style={{ gridTemplateColumns: 'max-content minmax(0, 1fr)' }}>
        {heatmap.stages.map((stage, s) => (
          <div key={stage} className="contents">
            <span className="text-[.85em] font-bold">{stage.replace(/ Stage$/, '')}</span>
            <div className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
              {night.times.map((time, t) => {
                const v = night.values[s]?.[t];
                const label = describe(s, t);
                return (
                  <span
                    key={time}
                    className={`admin-cell ${v == null ? 'masked' : ''}`}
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
        <div className="relative h-[1.3em] text-[.7em] text-mute">
          {night.times.map((time, t) => (t % labelEvery === 0
            ? <span key={time} className="absolute top-0" style={{ left: `${(t / cols) * 100}%` }}>{clockOf(time)}</span>
            : null))}
        </div>
      </div>
      <p className="mt-4 text-[.75em] text-mute">30-minute slots · hatched: fewer than 10 fans, hidden for privacy</p>
    </section>
  );
}
