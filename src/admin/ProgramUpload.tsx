import { useState, type FormEvent } from 'react';
import { ApiError, uploadProgram } from '../api';

type Result = { ok: true; text: string } | { ok: false; text: string };

export function ProgramUpload({ token, onUnauthorized }: { token: string; onUnauthorized: () => void }) {
  const [stages, setStages] = useState<File | null>(null);
  const [slots, setSlots] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!stages || !slots) return;
    setBusy(true);
    setResult(null);
    try {
      const done = await uploadProgram(token, stages, slots);
      setResult({ ok: true, text: `Program loaded: ${done.stages} stages, ${done.slots} sets.` });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return onUnauthorized();
      // The backend names the line and the reason; the old program stays in place
      setResult({ ok: false, text: err instanceof ApiError && err.status === 400 ? err.code : "Couldn't upload the program. Try again." });
    } finally {
      setBusy(false);
    }
  };

  const picker = (label: string, set: (f: File | null) => void, file: File | null) => (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-sheet px-4 py-3 shadow-[inset_0_0_0_1px_var(--color-edge)]">
      <span className="font-bold">{label}</span>
      <span className="truncate text-[.85em] text-mute">{file?.name ?? 'Choose file…'}</span>
      <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => set(e.target.files?.[0] ?? null)} />
    </label>
  );

  return (
    <form className="admin-card flex flex-col gap-3" onSubmit={(e) => void submit(e)} aria-label="Program">
      <p className="admin-kicker">Program</p>
      <p className="text-[.85em] text-mute">Stages and sets, from two CSV files. A bad line is rejected and the old program stays.</p>
      {picker('stages.csv', setStages, stages)}
      {picker('slots.csv', setSlots, slots)}
      <button type="submit" className="admin-btn self-start" disabled={!stages || !slots || busy}>
        {busy ? 'Uploading…' : 'Upload program'}
      </button>
      {result && (
        <p className={`text-[.9em] font-semibold ${result.ok ? 'text-green' : 'text-[#ff8a8a]'}`} role="status">{result.text}</p>
      )}
    </form>
  );
}
