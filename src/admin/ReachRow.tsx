import type { Reach } from '../types';
import { useCountUp } from '../ui/useCountUp';
import { formatCount } from './stats';

function Figure({ label, value, note, hot }: { label: string; value: number; note?: string; hot?: boolean }) {
  const shown = useCountUp(value, 1400);
  return (
    <div className="admin-card">
      <p className="admin-kicker">{label}</p>
      <p className={`admin-big mt-3 tabular-nums ${hot ? 'admin-glow' : ''}`}>{formatCount(shown)}</p>
      {note && <p className="mt-2 text-[.8em] font-semibold text-mute">{note}</p>}
    </div>
  );
}

export function ReachRow({ reach }: { reach: Reach }) {
  return (
    <section className="grid grid-cols-2 gap-[inherit] lg:grid-cols-4" aria-label="Reach">
      <Figure label="Recaps created" value={reach.recaps} />
      <Figure label="Shared to story" value={reach.shares} />
      <Figure label="Link visits" value={reach.linkVisits} />
      <Figure label="Story views" value={reach.estimatedViews} note="estimated" hot />
    </section>
  );
}
