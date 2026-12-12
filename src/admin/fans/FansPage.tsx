// /admin/fans: what fans told us at the end of their recap. Who they want next year (and the list they vote from),
// and the persona they turned out to be.
import { useEffect, useMemo, useState } from 'react';
import { getLineup, getPersonaStats, getVoteCandidates, getVoteResults, saveVoteCandidates } from '../../api';
import type { ArtistVotes, PersonaKey, PersonaStats, VoteCandidate, VoteCandidates } from '../../types';
import { useAdmin, useUnsavedChanges } from '../AdminContext';
import { formatCount, percentOf } from '../stats';
import { AdminButton, Card, ConfirmInline, EmptyState, Select, Status, TextInput } from '../ui/components';
import { Icon } from '../ui/icons';
import { adminToast } from '../ui/toast';
import { useAdminApi } from '../ui/useAdminApi';
import { changed, clean, MAX_NAME, move, problem, withOrigin } from './candidates';
import './fans.css';

const PERSONA: Record<PersonaKey, string> = {
  NIGHT_OWL: 'The Night Owl', STAGE_HOPPER: 'The Stage Hopper', STAGE_LOYALIST: 'Main Stage Loyalist',
  FRONT_ROW: 'The Front Row', EXPLORER: 'The Explorer',
};

export function FansPage() {
  const { simulated } = useAdmin();
  const load = useAdminApi();
  const [results, setResults] = useState<ArtistVotes[] | null>(null);
  const [candidates, setCandidates] = useState<VoteCandidates | null>(null);
  const [lineup, setLineup] = useState<string[]>([]);
  const [personas, setPersonas] = useState<PersonaStats | null>(null);

  useEffect(() => {
    let cancelled = false;
    void load.run(() => Promise.all([getVoteResults(), getVoteCandidates(), getLineup(true)]), "Couldn't load the votes.")
      .then((all) => {
        if (cancelled || !all) return;
        setResults(all[0]);
        setCandidates(all[1]);
        setLineup([...new Set(all[2].map((s) => s.artist))].sort((a, b) => a.localeCompare(b)));
      });
    getPersonaStats(true).then((p) => { if (!cancelled) setPersonas(p); }, () => {});
    return () => { cancelled = true; };
    // Simulating fans (Settings) changes the numbers
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [simulated]);

  if (load.error) return <Status text={load.error} />;
  if (!results || !candidates) return <Status text="Loading…" />;

  return (
    <div className="admin-grid">
      <div className="flex min-w-0 flex-col gap-[clamp(14px,1.4vw,24px)]">
        <VoteResults results={results} list={candidates.candidates} />
        <Personas stats={personas} />
      </div>
      <CandidatesEditor saved={candidates} lineup={lineup} onSaved={setCandidates} />
    </div>
  );
}

function VoteResults({ results, list }: { results: ArtistVotes[]; list: VoteCandidate[] }) {
  const rows = withOrigin(results, list);
  const max = rows.reduce((m, r) => Math.max(m, r.votes ?? 0), 0);
  const shown = rows.filter((r) => r.votes != null);
  const few = rows.length - shown.length;
  return (
    <Card title="Who fans want next year">
      {!rows.length && <EmptyState icon={<Icon name="fans" size={28} />} text="No votes yet. Fans vote on the last page of their recap." />}
      <ol className="fans-votes">
        {shown.map((r, i) => (
          <li key={r.artist}>
            <span className={`font-display text-[1.3em] ${i < 3 ? 'text-green' : 'text-mute'}`}>{i + 1}</span>
            <span className="min-w-0">
              <span className="block truncate font-bold">{r.artist}</span>
              <span className="block text-[.8em] text-mute">{r.offered ? 'on your list' : 'typed by fans'}</span>
            </span>
            <span className="h-3.5 rounded-full bg-[#ffffff0d]">
              <span className="admin-bar block" style={{ width: `${Math.max(2, percentOf(r.votes!, max))}%`, ['--d' as string]: `${i * 0.05}s` }} />
            </span>
            <span className="text-right font-bold tabular-nums">{formatCount(r.votes!)}</span>
          </li>
        ))}
      </ol>
      {few > 0 && (
        <p className="mt-4 text-[.85em] text-mute">
          {shown.length ? `And ${few} more ${few === 1 ? 'name' : 'names'}` : `${few} ${few === 1 ? 'name' : 'names'} so far`}, each with fewer than 10 votes: hidden for privacy.
        </p>
      )}
    </Card>
  );
}

function Personas({ stats }: { stats: PersonaStats | null }) {
  const list = stats?.personas;
  return (
    <Card title="Who fans turned out to be">
      {!list && <p className="text-mute">Shows once at least 10 fans share their stats. Simulated fans don't count here.</p>}
      {list && (
        <ul className="flex flex-col gap-3">
          {[...list].sort((a, b) => (b.percent ?? -1) - (a.percent ?? -1)).map((p) => (
            <li key={p.key} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_3.5em] items-center gap-3">
              <span className="truncate font-bold">{PERSONA[p.key]}</span>
              <span className="h-3 rounded-full bg-[#ffffff0d]">
                {p.percent != null && <span className="admin-bar block" style={{ width: `${Math.max(2, p.percent)}%` }} />}
              </span>
              <span className="text-right tabular-nums" title={p.percent == null ? 'Fewer than 10 fans: hidden for privacy' : undefined}>
                {p.percent == null ? '—' : `${p.percent}%`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function CandidatesEditor({ saved, lineup, onSaved }: { saved: VoteCandidates; lineup: string[]; onSaved: (c: VoteCandidates) => void }) {
  const [draft, setDraft] = useState<VoteCandidate[]>(saved.candidates);
  const saving = useAdminApi();
  const dirty = changed(saved.candidates, draft);
  useUnsavedChanges(dirty);
  const wrong = useMemo(() => problem(draft, lineup), [draft, lineup]);

  const set = (i: number, c: VoteCandidate) => setDraft(draft.map((d, j) => (j === i ? c : d)));

  const save = async (list: VoteCandidate[]) => {
    const done = await saving.run(() => saveVoteCandidates(clean(list)));
    if (!done) return;
    onSaved(done);
    setDraft(done.candidates);
    adminToast(done.defaults ? 'Back to our suggestions' : 'Vote list saved');
  };

  return (
    <Card title="The artists fans vote from" actions={dirty ? <span className="text-[.8em] font-bold text-[#ffd36e]">Unsaved changes</span> : undefined}>
      <p className="mb-4 text-[.9em] text-mute">
        Each fan is offered 4 names: first those you linked to the artists they saw the most, then the rest, top to bottom.
        Artists in this year's lineup are never offered. Fans can still type any name.
      </p>
      {saved.defaults && (
        <p className="mb-4 rounded-xl bg-sheet p-3 text-[.9em]">These are our suggestions, built from who sounds like whom. Change anything and save to make the list yours.</p>
      )}

      <ol className="fans-cands">
        {draft.map((c, i) => (
          <li key={i}>
            <div className="flex items-center gap-2">
              <span className="admin-calib-n">{i + 1}</span>
              <TextInput value={c.name} maxLength={MAX_NAME} placeholder="Artist" aria-label={`Artist ${i + 1}`}
                onChange={(e) => set(i, { ...c, name: e.target.value })} />
              <button type="button" className="admin-icon-btn" disabled={i === 0} aria-label={`Move ${c.name || 'artist'} up`}
                onClick={() => setDraft(move(draft, i, i - 1))}>↑</button>
              <button type="button" className="admin-icon-btn" disabled={i === draft.length - 1} aria-label={`Move ${c.name || 'artist'} down`}
                onClick={() => setDraft(move(draft, i, i + 1))}>↓</button>
              <button type="button" className="admin-icon-btn" aria-label={`Remove ${c.name || 'artist'}`}
                onClick={() => setDraft(draft.filter((_, j) => j !== i))}>×</button>
            </div>
            <div className="fans-related">
              <span className="text-[.8em] text-mute">For fans of</span>
              {c.relatedTo.map((a) => (
                <button key={a} type="button" className="fans-chip" aria-label={`Remove ${a}`}
                  onClick={() => set(i, { ...c, relatedTo: c.relatedTo.filter((r) => r !== a) })}>{a} ×</button>
              ))}
              <Select value="" aria-label={`Show ${c.name || 'this artist'} to fans of`} className="admin-input fans-add"
                onChange={(e) => { if (e.target.value) set(i, { ...c, relatedTo: [...c.relatedTo, e.target.value] }); }}>
                <option value="">{c.relatedTo.length ? '+ another' : 'anyone (+ pick)'}</option>
                {lineup.filter((a) => !c.relatedTo.includes(a)).map((a) => <option key={a} value={a}>{a}</option>)}
              </Select>
            </div>
          </li>
        ))}
      </ol>

      <AdminButton variant="secondary" className="mt-3" onClick={() => setDraft([...draft, { name: '', relatedTo: [] }])}>+ Add artist</AdminButton>

      {(wrong || saving.error) && <p className="admin-field-error mt-4" role="alert">{wrong ?? saving.error}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <AdminButton busy={saving.busy} disabled={!dirty || !!wrong} onClick={() => void save(draft)}>Save list</AdminButton>
        {dirty && <AdminButton variant="secondary" disabled={saving.busy} onClick={() => setDraft(saved.candidates)}>Discard</AdminButton>}
        {!saved.defaults && (
          <ConfirmInline question="Go back to our suggestions? Your list is removed." confirmLabel="Reset" onConfirm={() => void save([])} busy={saving.busy}>
            {(ask) => <AdminButton variant="danger" className="ml-auto" onClick={ask} disabled={saving.busy}>Reset to our suggestions</AdminButton>}
          </ConfirmInline>
        )}
      </div>
    </Card>
  );
}
