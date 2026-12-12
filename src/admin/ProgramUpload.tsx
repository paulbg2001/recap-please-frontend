import { useState, type FormEvent } from 'react';
import { uploadProgram } from '../api';
import { AdminButton, Card } from './ui/components';
import { adminToast } from './ui/toast';
import { useAdminApi } from './ui/useAdminApi';

/** Stages and sets from two CSV files. A bad line is refused with its number, and the old program stays. */
export function ProgramUpload({ onLoaded }: { onLoaded: () => void }) {
  const [stages, setStages] = useState<File | null>(null);
  const [slots, setSlots] = useState<File | null>(null);
  const { run, busy, error } = useAdminApi();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!stages || !slots) return;
    const done = await run(() => uploadProgram(stages, slots), "Couldn't upload the program. Try again.");
    if (!done) return;
    adminToast(`Program loaded: ${done.stages} places, ${done.slots} sets`);
    setStages(null);
    setSlots(null);
    onLoaded();
  };

  const picker = (label: string, set: (f: File | null) => void, file: File | null) => (
    <label className="admin-file">
      <span className="font-bold">{label}</span>
      <span className="truncate text-[.85em] text-mute">{file?.name ?? 'Choose file…'}</span>
      <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => set(e.target.files?.[0] ?? null)} />
    </label>
  );

  return (
    <Card title="Upload program">
      <form className="flex flex-col gap-3" onSubmit={(e) => void submit(e)}>
        <p className="text-[.85em] text-mute">Replaces every place and set. A bad line is refused with its number, and the current program stays.</p>
        {picker('stages.csv', setStages, stages)}
        {picker('slots.csv', setSlots, slots)}
        <AdminButton type="submit" className="self-start" disabled={!stages || !slots} busy={busy}>
          {busy ? 'Uploading…' : 'Upload program'}
        </AdminButton>
        {error && <p className="admin-field-error" role="alert">{error}</p>}
      </form>
    </Card>
  );
}
