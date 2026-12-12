// Track 09: one night on the plan, with a slider from 18:00 to 06:00.
import { useEffect, useState } from 'react';
import { dotAt, NIGHT_MINUTES, rewindClock } from '../compute/nightRewind';
import { PLAN } from '../data/mapPlan';
import { useStory, type WidgetProps } from '../story';

/** Minutes of the night per second of play. */
const SPEED = 55;
/** A clip pops up this close to its time. */
const NEAR = 14;
const CARD = { w: 46, h: 58 };

const line = (points: { x: number; y: number }[]) => points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

export function RewindWidget({ active }: WidgetProps) {
  const { data: { plan, nightRewind }, thumb } = useStory();
  const [t, setT] = useState(() => nightRewind?.points[0].tMin ?? 0);
  const [playing, setPlaying] = useState(false);
  if (playing && !active) setPlaying(false);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let raf = requestAnimationFrame(function step(now) {
      const minutes = ((now - last) / 1000) * SPEED;
      last = now;
      setT((old) => Math.min(NIGHT_MINUTES, old + Math.max(0, minutes)));
      raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [playing]);
  if (playing && t >= NIGHT_MINUTES) setPlaying(false);

  if (!nightRewind) return <div className="v-need v-glass"><b>Before sunset</b><p>All your sets were in daylight.</p></div>;
  const { points, schedule } = nightRewind;
  const dot = dotAt(points, t);
  const near = points.filter((p) => p.clipId && Math.abs(p.tMin - t) < NEAR).sort((a, b) => Math.abs(a.tMin - t) - Math.abs(b.tMin - t))[0];
  const card = near && {
    x: Math.min(PLAN.width - CARD.w - 2, Math.max(2, near.x - CARD.w / 2)),
    y: near.y - CARD.h - 10 >= 2 ? near.y - CARD.h - 10 : Math.min(PLAN.height - CARD.h - 2, near.y + 12),
    src: thumb(near.clipId)?.src,
  };

  function toggle() {
    if (!playing && t >= NIGHT_MINUTES) setT(0);
    setPlaying(!playing);
  }

  return (
    <div className="v-rw v-glass">
      <svg viewBox={`0 0 ${PLAN.width} ${PLAN.height}`} aria-hidden="true">
        <rect x="0" y="168" width="300" height="32" fill="rgba(61,120,200,.18)" />
        <path d="M0 168 Q75 160 150 168 T300 166" fill="none" stroke="rgba(160,200,255,.5)" strokeWidth="1.5" />
        {plan.map((s) => (
          <g key={s.name}>
            <rect x={s.x - s.w / 2} y={s.y - s.h / 2} width={s.w} height={s.h} rx="6" fill={s.color} fillOpacity=".12" stroke={s.color} />
            <text x={s.x} y={s.y + 4} textAnchor="middle">{s.label}</text>
          </g>
        ))}
        <path d={line(points)} fill="none" stroke="rgba(244,244,239,.25)" strokeWidth="2" strokeDasharray="3 5" />
        {points.slice(1).map((to, i) => {
          if (i >= dot.passed) return null;
          const end = i === dot.passed - 1 ? dot : to;
          // Nothing was filmed on the way: the line stays dashed
          const moving = to.tMin - points[i].tMin > 20;
          return <path key={to.tMin} d={line([points[i], end])} fill="none" stroke="#62ff3b" strokeWidth="3" strokeLinecap="round" strokeDasharray={moving ? '2 7' : undefined} />;
        })}
        {points.filter((p) => p.clipId).map((p) => <rect key={p.tMin} x={p.x - 4} y={p.y - 4} width="8" height="8" rx="2" fill="#f4f4ef" />)}
        <circle cx={dot.x} cy={dot.y} r="7" fill="#62ff3b" />
        <circle cx={dot.x} cy={dot.y} r="14" fill="none" stroke="#62ff3b" opacity=".5" />
        {near && card && (
          <g transform={`translate(${card.x} ${card.y})`}>
            <rect width={CARD.w} height={CARD.h} rx="2" fill="#f4f4ef" />
            <rect x="3" y="3" width={CARD.w - 6} height={CARD.w - 6} fill="#151515" />
            {card.src && <image href={card.src} x="3" y="3" width={CARD.w - 6} height={CARD.w - 6} preserveAspectRatio="xMidYMid slice" />}
            <text x={CARD.w / 2} y={CARD.h - 5} textAnchor="middle" className="v-caption">{rewindClock(near.tMin)}</text>
          </g>
        )}
      </svg>
      <div className="v-rwrow">
        <button type="button" className="v-pbtn" aria-label={playing ? 'Pause the night' : 'Play the night'} onClick={toggle}>{playing ? '❚❚' : '▶'}</button>
        <input
          type="range" min={0} max={NIGHT_MINUTES} step={1} value={Math.round(t)} aria-label="Time of night" aria-valuetext={rewindClock(t)}
          onChange={(e) => { setPlaying(false); setT(Number(e.target.value)); }}
        />
        <b>{rewindClock(t)}</b>
      </div>
      <div className="v-rwnow">
        {schedule.map(({ stage, sets }) => (
          <div key={stage.name}><small style={{ color: stage.color }}>{stage.label}</small>{sets.find((s) => t >= s.from && t < s.to)?.artist ?? '—'}</div>
        ))}
      </div>
    </div>
  );
}
