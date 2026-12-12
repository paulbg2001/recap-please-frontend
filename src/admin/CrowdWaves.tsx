// The night as waves, one per stage, like the story's "peak" world. The same numbers as the heatmap, on one scale.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import type { Heatmap } from '../types';
import { clockOf, heatmapNights, pickNight } from './heatmapNights';
import { NightTabs } from './NightTabs';
import { formatCount, maxOf } from './stats';
import { peakOf, runs, smoothLine } from './waves';
import './charts.css';

const RIDGE = 92;
/** Ridges overlap: the next baseline is closer than a ridge is tall. */
const STEP = 70;
const TOP = 26;
const AXIS = 26;
/** Room for the stage names, on the left. */
const LABELS = 84;
/** Fainter copies under each line, at these shares of its height. */
const ECHOES = [.72, .46, .22];

export function CrowdWaves({ heatmap, picked, onPick }: { heatmap: Heatmap; picked: string | null; onPick: (night: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [at, setAt] = useState<number | null>(null);
  const { stages } = heatmap;
  const nights = useMemo(() => heatmapNights(heatmap), [heatmap]);
  const night = pickNight(nights, picked);
  const times = useMemo(() => (night?.times ?? []).map(clockOf), [night]);
  const values = night?.values ?? [];
  // The same scale for every night, so they compare
  const max = maxOf(heatmap.values);
  const drawable = night !== undefined && times.length > 1;

  useEffect(() => {
    if (!box.current) return;
    const resized = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    resized.observe(box.current);
    return () => resized.disconnect();
  }, [drawable]);

  if (!drawable) return null;

  const x = (t: number) => LABELS + (t / (times.length - 1)) * (width - LABELS - 8);
  const baseline = (s: number) => TOP + RIDGE + s * STEP;
  const rise = (v: number) => (v / max) * RIDGE;
  const height = baseline(stages.length - 1) + AXIS;
  // On a narrow screen every hour would run into the next
  const every = Math.max(1, Math.ceil((times.length * 46) / Math.max(1, width - LABELS) / 2)) * 2;

  const onKey = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    setAt((t) => Math.min(times.length - 1, Math.max(0, (t ?? (step > 0 ? -1 : times.length)) + step)));
  };

  return (
    <section className="admin-card waves-card" aria-label="The night, wave by wave">
      <p className="admin-kicker">The night, wave by wave</p>
      <p className="mt-1 text-[.85em] text-mute">Fans at each stage every 30 minutes, all on the same scale</p>
      <NightTabs nights={nights} night={night} onPick={(n) => { setAt(null); onPick(n); }} />
      <div
        ref={box} className="waves" style={{ height }} tabIndex={0} role="img"
        aria-label={stages.map((stage, s) => {
          const peak = peakOf(values[s]);
          return peak ? `${stage}: fullest at ${times[peak.index]}, ${formatCount(peak.value)} fans` : `${stage}: hidden`;
        }).join('. ')}
        onKeyDown={onKey} onBlur={() => setAt(null)}
        onPointerMove={(e) => {
          const left = e.clientX - e.currentTarget.getBoundingClientRect().left;
          const t = Math.round(((left - LABELS) / (width - LABELS - 8)) * (times.length - 1));
          setAt(Math.min(times.length - 1, Math.max(0, t)));
        }}
        onPointerLeave={() => setAt(null)}
      >
        {width > 0 && (
          <svg key={night.night} width={width} height={height} aria-hidden="true">
            <defs>
              <linearGradient id="wave-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#00ff00" stopOpacity=".5" />
                <stop offset="1" stopColor="#00ff00" stopOpacity="0" />
              </linearGradient>
            </defs>
            {stages.map((stage, s) => {
              const base = baseline(s);
              const peak = peakOf(values[s]);
              return (
                <g key={stage} style={{ '--d': `${s * .18}s` } as CSSProperties}>
                  <line className="wave-base" x1={LABELS} x2={width - 8} y1={base} y2={base} />
                  <text className="wave-stage" x="0" y={base}>{stage.replace(/ Stage$/, '')}</text>
                  {runs(values[s]).map((run) => {
                    const line = (share: number) => smoothLine(run.values.map((v, i) => ({ x: x(run.from + i), y: base - rise(v) * share })));
                    const top = line(1);
                    const area = `${top}V${base}H${x(run.from)}Z`;
                    return (
                      <g key={run.from} className="wave">
                        <path className="wave-back" d={area} />
                        <path className="wave-area" d={area} />
                        {ECHOES.map((share) => <path key={share} className="wave-echo" d={line(share)} style={{ opacity: share * .6 }} />)}
                        <path className="wave-line" d={top} pathLength={1} />
                        <path className="wave-spark" d={top} pathLength={1} />
                      </g>
                    );
                  })}
                  {peak && at === null && (
                    <g className="wave-peak">
                      <circle cx={x(peak.index)} cy={base - rise(peak.value)} r="4" />
                      <text x={x(peak.index)} y={base - rise(peak.value) - 10} textAnchor="middle">{formatCount(peak.value)} · {times[peak.index]}</text>
                    </g>
                  )}
                </g>
              );
            })}
            {times.map((time, t) => t % every === 0 && (
              <text key={time} className={`wave-time ${at === t ? 'on' : ''}`} x={x(t)} y={height - 4} textAnchor="middle">{time}</text>
            ))}
            {at !== null && (
              <g className="wave-cross">
                <line x1={x(at)} x2={x(at)} y1={TOP - 10} y2={height - AXIS} />
                {stages.map((stage, s) => {
                  const v = values[s][at];
                  return v != null && <circle key={stage} cx={x(at)} cy={baseline(s) - rise(v)} r="5" />;
                })}
              </g>
            )}
          </svg>
        )}
        {at !== null && (
          <div className={`wave-tip ${x(at) > width * .65 ? 'left' : ''}`} style={{ transform: `translateX(${x(at)}px)` }} aria-live="polite">
            <div>
              <b>{times[at]}</b>
              {stages.map((stage, s) => {
                const v = values[s][at];
                return <p key={stage}><span>{stage.replace(/ Stage$/, '')}</span><strong>{v == null ? 'under 10' : formatCount(v)}</strong></p>;
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
