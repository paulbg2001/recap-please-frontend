// /admin/recap: what the end of every recap says about next year. The countdown, the dates and place, the tickets
// link and priority access. Fans read it as soon as it's saved, and what they do with it comes back here.
import { useEffect, useState } from 'react';
import { getReach, getRecapSettings, saveRecapSettings } from '../../api';
import type { Reach, RecapSettings } from '../../types';
import { useUnsavedChanges } from '../AdminContext';
import { formatCount } from '../stats';
import { AdminButton, Card, Field, Status, TextInput, Toggle } from '../ui/components';
import { adminToast } from '../ui/toast';
import { useAdminApi } from '../ui/useAdminApi';

/** "2027-07-07T16:00:00" ↔ the "2027-07-07T16:00" of a datetime-local field. */
const toField = (at: string | null) => (at ? at.slice(0, 16) : '');
const fromField = (value: string) => (value ? `${value}:00` : null);
const blank = (s: string | null) => (s && s.trim() ? s.trim() : null);

function normalized(s: RecapSettings): RecapSettings {
  return { ...s, nextDates: blank(s.nextDates), location: blank(s.location), ticketsUrl: blank(s.ticketsUrl),
    nextGatesOpenAt: s.nextGatesOpenAt && toField(s.nextGatesOpenAt) + ':00', ticketsOnSaleAt: s.ticketsOnSaleAt && toField(s.ticketsOnSaleAt) + ':00' };
}

export function RecapPage() {
  const load = useAdminApi();
  const saving = useAdminApi();
  const [saved, setSaved] = useState<RecapSettings | null>(null);
  const [draft, setDraft] = useState<RecapSettings | null>(null);
  const [reach, setReach] = useState<Reach | null>(null);

  useEffect(() => {
    let cancelled = false;
    void load.run(() => getRecapSettings(true), "Couldn't load the recap settings.").then((s) => {
      if (cancelled || !s) return;
      setSaved(s);
      setDraft(s);
    });
    getReach().then((r) => { if (!cancelled) setReach(r); }, () => {});
    return () => { cancelled = true; };
    // Once, on opening the page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dirty = !!saved && !!draft && JSON.stringify(normalized(saved)) !== JSON.stringify(normalized(draft));
  useUnsavedChanges(dirty);

  if (load.error) return <Status text={load.error} />;
  if (!draft) return <Status text="Loading…" />;

  const set = <K extends keyof RecapSettings>(key: K, value: RecapSettings[K]) => setDraft({ ...draft, [key]: value });
  const wrong = draft.priorityAccess && !draft.ticketsOnSaleAt ? 'Set when the tickets go on sale to turn priority access on.'
    : draft.ticketsUrl?.trim() && !/^https?:\/\/\S+$/i.test(draft.ticketsUrl.trim()) ? 'The tickets link must start with https://' : null;

  const save = async () => {
    const done = await saving.run(() => saveRecapSettings(normalized(draft)));
    if (!done) return;
    setSaved(done);
    setDraft(done);
    adminToast('Saved: fans see it in their next recap');
  };

  const year = draft.nextGatesOpenAt?.slice(0, 4) ?? 'next year';
  const where = [blank(draft.nextDates), blank(draft.location)].filter(Boolean).join(' · ');

  return (
    <div className="admin-grid">
      <form className="flex min-w-0 flex-col gap-[clamp(14px,1.4vw,24px)]" onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <Card title="Next year" actions={dirty ? <span className="text-[.8em] font-bold text-[#ffd36e]">Unsaved changes</span> : undefined}>
          <div className="flex flex-col gap-4">
            <Field label="Gates open" help="The countdown at the end of every recap. Festival time (Romania).">
              {(id) => <TextInput id={id} type="datetime-local" value={toField(draft.nextGatesOpenAt)}
                onChange={(e) => set('nextGatesOpenAt', fromField(e.target.value))} />}
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Dates, as fans read them">
                {(id) => <TextInput id={id} value={draft.nextDates ?? ''} maxLength={60} placeholder="7–11 July 2027"
                  onChange={(e) => set('nextDates', e.target.value)} />}
              </Field>
              <Field label="Place">
                {(id) => <TextInput id={id} value={draft.location ?? ''} maxLength={60} placeholder="Costinești"
                  onChange={(e) => set('location', e.target.value)} />}
              </Field>
            </div>
          </div>
        </Card>

        <Card title="Tickets">
          <div className="flex flex-col gap-4">
            <Field label="Tickets link" help="Empty: no tickets button. Clicks are counted below.">
              {(id) => <TextInput id={id} type="url" value={draft.ticketsUrl ?? ''} maxLength={500} placeholder="https://beachplease.ro/tickets"
                onChange={(e) => set('ticketsUrl', e.target.value)} />}
            </Field>
            <Field label="General sale opens" help="Festival time. Priority codes work in the 24 hours before.">
              {(id) => <TextInput id={id} type="datetime-local" value={toField(draft.ticketsOnSaleAt)}
                onChange={(e) => set('ticketsOnSaleAt', fromField(e.target.value))} />}
            </Field>
            <Toggle checked={draft.priorityAccess} onChange={(on) => set('priorityAccess', on)}
              label={draft.priorityAccess ? 'Priority access on: fans with an account get a code' : 'Priority access off'} />
          </div>
        </Card>

        {(wrong || saving.error) && <p className="admin-field-error" role="alert">{wrong ?? saving.error}</p>}
        <div className="flex flex-wrap gap-2">
          <AdminButton type="submit" busy={saving.busy} disabled={!dirty || !!wrong}>Save</AdminButton>
          {dirty && <AdminButton variant="secondary" onClick={() => setDraft(saved)} disabled={saving.busy}>Discard</AdminButton>}
        </div>
      </form>

      <div className="flex min-w-0 flex-col gap-[clamp(14px,1.4vw,24px)]">
        <Card title="What fans see">
          <div className="rounded-xl bg-sheet p-4">
            <p className="font-bold">Next year, you're coming.</p>
            {draft.nextGatesOpenAt && <p className="mt-1 text-[.85em] text-mute">Countdown to {draft.nextGatesOpenAt.slice(0, 16).replace('T', ', ')}</p>}
            <p className="mt-2 text-[.9em]">
              {draft.priorityAccess && <><strong>Priority access unlocked: ABCD234XYZ.</strong> Buy {year} tickets 24h before everyone else. </>}
              {where && `${where}.`}
            </p>
            {blank(draft.ticketsUrl) && <span className="admin-pill stage mt-3">Get {year} tickets →</span>}
          </div>
          <p className="mt-3 text-[.8em] text-mute">At the end of every recap, under the shareable cards and the playlist.</p>
        </Card>

        <Card title="What fans did with it">
          {!reach && <p className="text-mute">Loading…</p>}
          {reach && (
            <dl className="grid grid-cols-[minmax(0,1fr)_max-content] gap-x-4 gap-y-2 text-[.95em]">
              <dt>Clicked the tickets link</dt><dd className="text-right font-bold tabular-nums">{formatCount(reach.ticketClicks)}</dd>
              <dt>Were shown a priority code</dt><dd className="text-right font-bold tabular-nums">{formatCount(reach.presaleShown)}</dd>
              <dt>Used their code at the ticket shop</dt><dd className="text-right font-bold tabular-nums">{formatCount(reach.presaleUsed)}</dd>
            </dl>
          )}
          <p className="mt-3 text-[.8em] text-mute">From fans who share their stats.</p>
        </Card>
      </div>
    </div>
  );
}
