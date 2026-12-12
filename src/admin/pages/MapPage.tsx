// The places on the festival map (M1). Until the map editor (M3), the list of them, with the CSV export.
import { useEffect, useState } from 'react';
import { exportPlacesCsv, getAdminPlaces } from '../../api';
import type { Stage, StageType } from '../../types';
import { AdminButton, Card, EmptyState, Status } from '../ui/components';
import { Icon } from '../ui/icons';
import { Table, type Column } from '../ui/Table';
import { adminToast } from '../ui/toast';
import { useAdminApi } from '../ui/useAdminApi';

const TYPE_LABEL: Record<StageType, string> = { STAGE: 'Stage', ACTIVITY: 'Activation', SPONSOR_ZONE: 'Sponsor zone' };

export function MapPage() {
  const [places, setPlaces] = useState<Stage[] | null>(null);
  const { run, error } = useAdminApi();
  const exporting = useAdminApi();

  useEffect(() => {
    let cancelled = false;
    void run(() => getAdminPlaces(), "Couldn't load the places.").then((all) => { if (!cancelled && all) setPlaces(all); });
    return () => { cancelled = true; };
  }, [run]);

  const download = async () => {
    const csv = await exporting.run(() => exportPlacesCsv());
    if (!csv) return;
    const url = URL.createObjectURL(csv);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'stages.csv';
    a.click();
    URL.revokeObjectURL(url);
    adminToast('stages.csv downloaded');
  };

  const columns: Column<Stage>[] = [
    { key: 'name', label: 'Name', render: (p) => <span className={p.active === false ? 'text-mute' : 'font-bold'}>{p.name}</span>, sortValue: (p) => p.name },
    { key: 'type', label: 'Type', render: (p) => <span className={`admin-pill ${p.type.toLowerCase()}`}>{TYPE_LABEL[p.type]}</span>, sortValue: (p) => p.type },
    { key: 'tokens', label: 'Tokens', align: 'right', render: (p) => (p.tokens ? `+${p.tokens}` : '—'), sortValue: (p) => p.tokens ?? null },
    { key: 'hours', label: 'Open', render: (p) => (p.opensAt ? `${p.opensAt}–${p.closesAt}` : 'Always') },
    { key: 'radius', label: 'Radius', align: 'right', render: (p) => `${p.radiusMeters} m`, sortValue: (p) => p.radiusMeters },
    { key: 'active', label: 'Status', render: (p) => (p.active === false ? <span className="text-mute">Hidden</span> : 'Live') },
  ];

  return (
    <Card title="Places" actions={<AdminButton variant="secondary" busy={exporting.busy} onClick={() => void download()}>Export CSV</AdminButton>}>
      <p className="mb-4 text-[.9em] text-mute">Placing them with a click on the festival map comes with the map editor. Until then they come from the program upload.</p>
      {(error || exporting.error) && <p className="admin-field-error" role="alert">{error ?? exporting.error}</p>}
      {!places && !error && <Status text="Loading…" />}
      {places && (
        <Table columns={columns} rows={places} rowKey={(p) => p.id} initialSort={{ key: 'type' }}
          empty={<EmptyState icon={<Icon name="map" size={28} />} text="No places yet. Upload the program to add the stages." />} />
      )}
    </Card>
  );
}
