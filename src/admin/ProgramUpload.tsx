import { useState, type FormEvent } from 'react';
import { uploadProgram, uploadSetlists } from '../api';
import type { Slot } from '../types';
import { AdminButton, Card } from './ui/components';
import { saveFile } from './ui/download';
import { adminToast } from './ui/toast';
import { useAdminApi } from './ui/useAdminApi';

const SETLISTS_HEADER = 'artist,stage,startsAt,title,minutes';

/** A setlists.csv to fill in: one line per set of the program, the title and minutes left empty. */
export function setlistsTemplate(slots: Slot[]): string {
  const cell = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  const lines = [...slots].sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .map((s) => [s.artist, s.stage, s.startsAt.slice(0, 19), '', ''].map(cell).join(','));
  return [SETLISTS_HEADER, ...lines].join('\n') + '\n';
}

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

/**
 * The songs of each set, for the peak of slide 04 and the "Song of your summer" card. Replaces every setlist;
 * a bad line is refused with its number, and the current setlists stay.
 */
export function SetlistUpload({ slots, withSongs, onLoaded }: { slots: Slot[] | null; withSongs: number; onLoaded: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const { run, busy, error } = useAdminApi();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!file) return;
    const done = await run(() => uploadSetlists(file), "Couldn't upload the setlists. Try again.");
    if (!done) return;
    adminToast(`Setlists loaded: ${done.songs} songs in ${done.sets} sets`);
    setFile(null);
    onLoaded();
  };

  return (
    <Card title="Upload setlists">
      <form className="flex flex-col gap-3" onSubmit={(e) => void submit(e)}>
        <p className="text-[.85em] text-mute">
          One song per line, in the order played: <code>{SETLISTS_HEADER}</code>. The set is found by artist, stage and start.
          Minutes for every song of a set, or for none: then the songs share the set equally.
        </p>
        {slots && <p className="text-[.85em]">{withSongs} of {slots.length} sets have a setlist.</p>}
        <label className="admin-file">
          <span className="font-bold">setlists.csv</span>
          <span className="truncate text-[.85em] text-mute">{file?.name ?? 'Choose file…'}</span>
          <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>
        <div className="flex flex-wrap gap-2">
          <AdminButton type="submit" disabled={!file} busy={busy}>{busy ? 'Uploading…' : 'Upload setlists'}</AdminButton>
          <AdminButton variant="secondary" disabled={!slots?.length}
            onClick={() => slots && saveFile(new Blob([setlistsTemplate(slots)], { type: 'text/csv' }), 'setlists.csv')}>
            Download template
          </AdminButton>
        </div>
        {error && <p className="admin-field-error" role="alert">{error}</p>}
      </form>
    </Card>
  );
}
