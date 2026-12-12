import { formatClock, formatDuration } from '../lib/format';
import type { ConcertStat } from '../types';
import './charts.css';
import { formatCount, percentOf, topConcerts } from './stats';

const PRIVACY = 'Fewer than 10 fans: hidden for privacy';
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** "Wed 23:00": the day and the clock, read straight from the festival-local text. */
function when(at: string): string {
  const [y, m, d] = at.slice(0, 10).split('-').map(Number);
  return `${DAYS[new Date(y, m - 1, d).getDay()]} ${formatClock(at)}`;
}

export function TopConcerts({ stats }: { stats: ConcertStat[] }) {
  const top = topConcerts(stats);
  const max = top[0]?.fans ?? 0;

  return (
    <section className="admin-card" aria-label="Top audience per concert">
      <p className="admin-kicker">Top audience per concert</p>
      <p className="mt-1 text-[.85em] text-mute">Unique fans who were really there, and how long they stayed</p>
      <ol className="concerts mt-5 flex flex-col gap-3">
        {top.map((s, i) => (
          <li key={s.slot.id} className="concert grid grid-cols-[2em_minmax(0,1.1fr)_minmax(0,1.6fr)_5.5em] items-center gap-3" style={{ ['--d' as string]: `${i * 0.05}s` }}>
            <span className={`rank font-display text-[1.3em] ${i < 3 ? 'text-green' : 'text-mute'}`}>{i + 1}</span>
            <span className="min-w-0">
              <span className="block truncate font-bold">{s.slot.artist}</span>
              <span className="block truncate text-[.8em] text-mute">{s.slot.stage.replace(/ Stage$/, '')} · {when(s.slot.startsAt)}</span>
            </span>
            <span className="h-3.5 rounded-full bg-[#ffffff0d]" title={s.fans == null ? PRIVACY : undefined}>
              {s.fans != null && <span className="admin-bar block" style={{ width: `${Math.max(2, percentOf(s.fans, max))}%` }} />}
            </span>
            <span className="text-right" title={s.fans == null ? PRIVACY : undefined}>
              <span className="block font-bold tabular-nums">{s.fans == null ? '—' : formatCount(s.fans)}</span>
              <span className="block text-[.75em] text-mute">{s.avgMinutes == null ? '—' : `avg ${formatDuration(s.avgMinutes)}`}</span>
            </span>
          </li>
        ))}
      </ol>
      {!top.length && <p className="mt-6 text-mute">No recaps yet.</p>}
    </section>
  );
}
