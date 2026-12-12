// /admin/activations (M7): which activations bring people, and at what hour. Numbers under 10 fans stay hidden (M4).
import { useEffect, useMemo, useState } from 'react';
import { getActivationStats, getActivationTotals, getAdminPlaces } from '../../api';
import type { ActivationTotals } from '../../types';
import { useAdmin } from '../AdminContext';
import { formatCount } from '../stats';
import { AdminButton, Card, EmptyState, Status } from '../ui/components';
import { saveFile } from '../ui/download';
import { Icon } from '../ui/icons';
import { Table, type Column } from '../ui/Table';
import { useAdminApi } from '../ui/useAdminApi';
import { busiestHour, hoursLabel, nothingYet, sponsorCsv, toRows, type ActivationRow } from './activations';
import './activations.css';

const HIDDEN = 'Fewer than 10 fans: hidden for privacy';

export function ActivationsPage() {
  const { navigate, simulated } = useAdmin();
  const { run, error } = useAdminApi();
  const [data, setData] = useState<{ rows: ActivationRow[]; totals: ActivationTotals } | null>(null);

  // Simulating or clearing fans (Settings) changes the numbers: they load again
  useEffect(() => {
    let cancelled = false;
    void run(() => Promise.all([getActivationStats(), getActivationTotals(), getAdminPlaces()]), "Couldn't load the activations.")
      .then((all) => {
        if (cancelled || !all) return;
        const [stats, totals, places] = all;
        setData({ rows: toRows(stats, places), totals });
      });
    return () => { cancelled = true; };
  }, [run, simulated]);

  const columns: Column<ActivationRow>[] = useMemo(() => [
    { key: 'name', label: 'Activation', sortValue: (r) => r.name.toLowerCase(),
      render: (r) => (
        <span className="font-bold">{r.name}{!r.active && <span className="admin-pill ml-2">hidden</span>}</span>
      ) },
    { key: 'sponsor', label: 'Sponsor', sortValue: (r) => r.sponsor?.toLowerCase() ?? null, render: (r) => r.sponsor ?? <span className="text-mute">—</span> },
    { key: 'each', label: 'Tokens', align: 'right', sortValue: (r) => r.tokensEach, render: (r) => (r.tokensEach ? `+${r.tokensEach}` : '—') },
    { key: 'hours', label: 'Hours', render: (r) => <span className="whitespace-nowrap">{hoursLabel(r.opensAt, r.closesAt)}</span> },
    { key: 'checkins', label: 'Check-ins', align: 'right', sortValue: (r) => r.checkins, render: (r) => <Count value={r.checkins} /> },
    { key: 'wallets', label: 'Unique fans', align: 'right', sortValue: (r) => r.wallets, render: (r) => <Count value={r.wallets} /> },
    { key: 'given', label: 'Tokens given', align: 'right', sortValue: (r) => r.tokens, render: (r) => <Count value={r.tokens} /> },
    { key: 'byHour', label: 'By hour', render: (r) => <HourBars byHour={r.byHour} /> },
  ], []);

  if (!data) return error ? <Card><p className="admin-field-error" role="alert">{error}</p></Card> : <Status text="Loading the activations" />;

  const openOnMap = (r: ActivationRow) => navigate('map', `place=${r.placeId}`);
  const exportCsv = () => saveFile(new Blob([sponsorCsv(data.rows)], { type: 'text/csv;charset=utf-8' }), 'activations-for-sponsors.csv');

  return (
    <div className="flex flex-col gap-[clamp(14px,1.4vw,24px)]">
      <section className="grid grid-cols-1 gap-[inherit] sm:grid-cols-3" aria-label="Totals">
        <Figure label="Check-ins today" value={data.totals.checkinsToday} hot />
        <Figure label="Unique fans" value={data.totals.wallets} />
        <Figure label="BP tokens given" value={data.totals.tokens} />
      </section>

      <Card title="Activations" actions={
        data.rows.length > 0 && <AdminButton variant="secondary" onClick={exportCsv}>Export for sponsors</AdminButton>
      }>
        {!data.rows.length ? (
          <EmptyState icon={<Icon name="activations" size={28} />}
            text="No activations yet. Put one on the map and give it BP tokens: fans earn them by checking in there."
            action={<AdminButton variant="secondary" onClick={() => navigate('map')}>Open the map</AdminButton>} />
        ) : (
          <>
            {nothingYet(data.rows) && (
              <p className="mb-4 rounded-xl bg-sheet p-3 text-[.9em]">
                No check-ins yet, or fewer than 10 fans so far: the numbers show up from 10 fans on.{' '}
                <button type="button" className="font-bold text-green underline" onClick={() => navigate('map')}>Check the activations on the map</button>
              </p>
            )}
            <Table columns={columns} rows={data.rows} rowKey={(r) => r.placeId} onRowClick={openOnMap}
              initialSort={{ key: 'checkins', descending: true }} />
            <p className="mt-3 text-[.8em] text-mute">— = fewer than 10 fans, hidden for privacy. Click a row to see it on the map.</p>
          </>
        )}
      </Card>
    </div>
  );
}

function Figure({ label, value, hot }: { label: string; value: number | null; hot?: boolean }) {
  return (
    <div className="admin-card">
      <p className="admin-kicker">{label}</p>
      <p className={`admin-big mt-3 tabular-nums ${hot && value != null ? 'admin-glow' : ''}`} title={value == null ? HIDDEN : undefined}>
        {value == null ? '—' : formatCount(value)}
      </p>
    </div>
  );
}

function Count({ value }: { value: number | null }) {
  return value == null ? <span className="text-mute" title={HIDDEN}>—</span> : <>{formatCount(value)}</>;
}

/** 24 small bars, 00 to 23; a hidden hour is hatched, not empty, so it doesn't read as zero. */
function HourBars({ byHour }: { byHour: (number | null)[] }) {
  const max = busiestHour(byHour);
  const label = byHour.map((v, h) => `${String(h).padStart(2, '0')}:00 ${v ?? 'hidden'}`).join(', ');
  return (
    <span className="act-hours" role="img" aria-label={`Check-ins by hour: ${label}`}>
      {byHour.map((v, h) => (
        <span key={h} className={v == null ? 'act-hour act-hour-hidden' : 'act-hour'}
          style={v == null ? undefined : { height: `${max ? Math.max(6, (v / max) * 100) : 6}%` }}
          title={`${String(h).padStart(2, '0')}:00 · ${v == null ? HIDDEN : `${v} check-ins`}`} />
      ))}
    </span>
  );
}
