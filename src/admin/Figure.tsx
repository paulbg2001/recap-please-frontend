import { useCountUp } from '../ui/useCountUp';
import { formatCount } from './stats';
import './charts.css';

const HIDDEN = 'Fewer than 10 fans: hidden for privacy';

/** One number, counted up. null: hidden for privacy. */
export function Figure({ label, value, note, hot }: { label: string; value: number | null; note?: string; hot?: boolean }) {
  const shown = useCountUp(value ?? 0, 1400);
  return (
    <div className="admin-card admin-figure">
      <span className="figure-eq" aria-hidden="true"><i /><i /><i /><i /></span>
      <p className="admin-kicker">{label}</p>
      <p className={`admin-big mt-3 tabular-nums ${hot && value != null ? 'admin-glow' : ''}`} title={value == null ? HIDDEN : undefined}>
        {value == null ? '—' : formatCount(shown)}
      </p>
      {note && <p className="mt-2 text-[.8em] font-semibold text-mute">{note}</p>}
    </div>
  );
}
