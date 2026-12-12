// Every set by festival night, stage and time, with how many fans were really there; and the CSV upload.
import { useEffect, useMemo, useState } from 'react';
import { getConcertStats, getLineup } from '../../api';
import { formatClock } from '../../lib/format';
import type { Slot } from '../../types';
import { nightOf } from '../nights';
import { ProgramUpload } from '../ProgramUpload';
import { formatCount } from '../stats';
import { Card, EmptyState, Status, TextInput } from '../ui/components';
import { Icon } from '../ui/icons';
import { Table, type Column } from '../ui/Table';
import { useAdminApi } from '../ui/useAdminApi';

type Row = Slot & { fans: number | null | undefined };

export function ProgramPage() {
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [fans, setFans] = useState<Map<number, number | null>>(new Map());
  const [query, setQuery] = useState('');
  const [version, setVersion] = useState(0);
  const { run, error } = useAdminApi();

  useEffect(() => {
    let cancelled = false;
    void run(() => getLineup(true), "Couldn't load the program.").then((lineup) => { if (!cancelled && lineup) setSlots(lineup); });
    // Fans per set only exist once there are recaps (A4); without them the column stays empty
    getConcertStats().then(
      (stats) => { if (!cancelled) setFans(new Map(stats.map((s) => [s.slot.id, s.fans]))); },
      () => {},
    );
    return () => { cancelled = true; };
  }, [run, version]);

  const nights = useMemo(() => {
    const q = query.trim().toLowerCase();
    const byNight = new Map<string, Row[]>();
    for (const slot of slots ?? []) {
      if (q && !slot.artist.toLowerCase().includes(q) && !slot.stage.toLowerCase().includes(q)) continue;
      const night = nightOf(slot.startsAt);
      byNight.set(night, [...(byNight.get(night) ?? []), { ...slot, fans: fans.get(slot.id) }]);
    }
    return [...byNight.entries()];
  }, [slots, fans, query]);

  const columns: Column<Row>[] = [
    { key: 'time', label: 'Time', render: (s) => `${formatClock(s.startsAt)}–${formatClock(s.endsAt)}`, sortValue: (s) => s.startsAt },
    { key: 'artist', label: 'Artist', render: (s) => <span className="font-bold">{s.artist}</span>, sortValue: (s) => s.artist },
    { key: 'stage', label: 'Stage', render: (s) => s.stage, sortValue: (s) => s.stage },
    { key: 'fans', label: 'Fans', align: 'right', sortValue: (s) => s.fans ?? null,
      render: (s) => (s.fans == null ? <span className="text-mute" title={s.fans === null ? 'Fewer than 10 fans: hidden for privacy' : 'No recaps yet'}>—</span> : formatCount(s.fans)) },
  ];

  return (
    <div className="admin-grid">
      <div className="flex min-w-0 flex-col gap-[clamp(14px,1.4vw,24px)]">
        <Card title="Sets" actions={
          <TextInput data-admin-search type="search" placeholder="Search artist or stage  ( / )" value={query}
            onChange={(e) => setQuery(e.target.value)} className="admin-input max-w-64" aria-label="Search sets" />
        }>
          {error && <p className="admin-field-error" role="alert">{error}</p>}
          {!slots && !error && <Status text="Loading…" />}
          {slots && !nights.length && (
            <EmptyState icon={<Icon name="program" size={28} />}
              text={query ? `Nothing matches “${query}”.` : 'No sets yet. Upload the program to start.'} />
          )}
          {nights.map(([night, rows]) => (
            <div key={night} className="mb-6 last:mb-0">
              <p className="mb-2 font-display text-[1.4em] uppercase">{night} <span className="text-[.6em] text-mute">· {rows.length} sets</span></p>
              <Table columns={columns} rows={rows} rowKey={(s) => s.id} initialSort={{ key: 'time' }} />
            </div>
          ))}
        </Card>
      </div>
      <ProgramUpload onLoaded={() => setVersion((v) => v + 1)} />
    </div>
  );
}
