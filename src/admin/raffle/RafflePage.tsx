// /admin/raffle (M7, on the M6 API): open or close the raffle, set up the prizes, draw the winners in front of the
// sponsors and keep every draw. Emails show masked; the full ones only leave in the winners CSV.
import { useCallback, useEffect, useState } from 'react';
import {
  configureRaffle, createPrize, deletePrize, drawRaffle, getAdminPrizes, getRaffle, getRaffleDraws, orderPrizes, updatePrize, winnersCsv,
} from '../../api';
import type { AdminPrize, PrizeInput, Raffle, RaffleDraw } from '../../types';
import { useAdmin, useUnsavedChanges } from '../AdminContext';
import { formatCount } from '../stats';
import { AdminButton, Card, EmptyState, Field, Status, TextInput, Toggle } from '../ui/components';
import { saveFile } from '../ui/download';
import { Icon } from '../ui/icons';
import { Table, type Column } from '../ui/Table';
import { adminToast } from '../ui/toast';
import { errorMessage, useAdminApi } from '../ui/useAdminApi';
import { DrawReveal } from './DrawReveal';
import { PrizeForm } from './PrizeForm';
import { PrizeGrid } from './PrizeGrid';
import {
  drawBlocker, formatWhen, fromDateTimeInput, imageProblem, moveItem, NEW_PRIZE, parseSeed, prizeProblem, toDateTimeInput, toInput, unitsToDraw,
} from './raffle';
import './raffle.css';

const NEW = 'new';
type Selected = number | typeof NEW | null;

const inputOf = (p: AdminPrize): PrizeInput => ({ name: p.name, description: p.description, sponsor: p.sponsor, quantity: p.quantity, active: p.active });
const same = (a: PrizeInput, b: PrizeInput) => JSON.stringify(toInput(a)) === JSON.stringify(toInput(b));

export function RafflePage() {
  const { simulated } = useAdmin();
  const load = useAdminApi();
  const saving = useAdminApi();
  const [raffle, setRaffle] = useState<Raffle | null>(null);
  const [prizes, setPrizes] = useState<AdminPrize[] | null>(null);
  const [draws, setDraws] = useState<RaffleDraw[]>([]);
  const [closesAt, setClosesAt] = useState('');
  const [selected, setSelected] = useState<Selected>(null);
  const [draft, setDraft] = useState<PrizeInput | null>(null);
  const [image, setImage] = useState<File | null>(null);
  const [seed, setSeed] = useState('');
  const [reveal, setReveal] = useState<{ draw: RaffleDraw; live: boolean } | null>(null);

  // Entrants and tickets change with every fan who enters, and with the simulator (Settings)
  const refreshRaffle = useCallback(async () => {
    const fresh = await load.run(() => getRaffle(true));
    if (fresh) setRaffle(fresh);
    return fresh;
  }, [load]);

  useEffect(() => {
    let cancelled = false;
    void load.run(() => Promise.all([getRaffle(true), getAdminPrizes(), getRaffleDraws()]), "Couldn't load the raffle.").then((all) => {
      if (cancelled || !all) return;
      setRaffle(all[0]);
      setClosesAt(toDateTimeInput(all[0].closesAt));
      setPrizes(all[1]);
      setDraws(all[2]);
    });
    return () => { cancelled = true; };
    // Once, and again when the simulated fans change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [simulated]);

  const original = typeof selected === 'number' ? prizes?.find((p) => p.id === selected) ?? null : null;
  const dirty = draft != null && (selected === NEW || image != null || (original != null && !same(inputOf(original), draft)));
  useUnsavedChanges(dirty);

  const open = (key: Selected) => {
    if (dirty && key !== selected) return adminToast('Save or close the prize you are editing first', 'error');
    const prize = typeof key === 'number' ? prizes?.find((p) => p.id === key) : null;
    setSelected(key);
    setDraft(key === NEW ? NEW_PRIZE : prize ? inputOf(prize) : null);
    setImage(null);
    saving.setError(null);
  };

  const chooseImage = (file: File | null) => {
    const wrong = file && imageProblem(file);
    if (wrong) return saving.setError(wrong);
    saving.setError(null);
    setImage(file);
  };

  const savePrize = async () => {
    if (!draft) return;
    const wrong = prizeProblem(draft);
    if (wrong) return saving.setError(wrong);
    const input = toInput(draft);
    const done = await saving.run(() => (selected === NEW ? createPrize(input, image) : updatePrize(Number(selected), input, image)));
    if (!done) return;
    setPrizes((list) => (selected === NEW ? [...(list ?? []), done] : (list ?? []).map((p) => (p.id === done.id ? done : p))));
    setSelected(done.id);
    setDraft(inputOf(done));
    setImage(null);
    adminToast(selected === NEW ? `${done.name} added` : 'Saved');
    void refreshRaffle();
  };

  const removePrize = async () => {
    if (typeof selected !== 'number') return;
    const id = selected;
    if ((await saving.run(() => deletePrize(id).then(() => true))) !== true) return;
    setPrizes((list) => (list ?? []).filter((p) => p.id !== id));
    setSelected(null);
    setDraft(null);
    adminToast('Deleted');
    void refreshRaffle();
  };

  const move = async (from: number, to: number) => {
    if (!prizes) return;
    const before = prizes;
    const next = moveItem(prizes, from, to);
    if (next === prizes) return;
    setPrizes(next);
    try {
      setPrizes(await orderPrizes(next.map((p) => p.id)));
    } catch (e) {
      setPrizes(before);
      adminToast(errorMessage(e, "The new order wasn't saved."), 'error');
    }
  };

  const setOpen = async (on: boolean, closing = raffle?.closesAt ?? null) => {
    const saved = await saving.run(() => configureRaffle(on, closing));
    if (!saved) return;
    setRaffle((r) => (r ? { ...r, open: saved.open, closesAt: saved.closesAt } : r));
    setClosesAt(toDateTimeInput(saved.closesAt));
    adminToast(saved.open ? 'The raffle is open: fans can enter' : 'The raffle is closed');
  };

  const draw = async () => {
    const parsed = parseSeed(seed);
    if ('error' in parsed) return saving.setError(parsed.error);
    const done = await saving.run(() => drawRaffle(parsed.seed), "The draw didn't run. Try again.");
    if (!done) return;
    setDraws((list) => [done, ...list]);
    setReveal({ draw: done, live: true });
  };

  const download = async (d: RaffleDraw) => {
    try {
      saveFile(await winnersCsv(d.id), `winners-${d.id}.csv`);
    } catch (e) {
      adminToast(errorMessage(e), 'error');
    }
  };

  if (!raffle || !prizes) {
    return load.error ? <Card><p className="admin-field-error" role="alert">{load.error}</p></Card> : <Status text="Loading the raffle" />;
  }

  const blocker = drawBlocker(raffle, prizes);
  const closingChanged = closesAt !== toDateTimeInput(raffle.closesAt);
  const historyColumns: Column<RaffleDraw>[] = [
    { key: 'at', label: 'When', sortValue: (d) => d.at, render: (d) => formatWhen(d.at) },
    { key: 'seed', label: 'Seed', render: (d) => <span className="tabular-nums">{d.seed}</span> },
    { key: 'winners', label: 'Winners', align: 'right', sortValue: (d) => d.winners.length, render: (d) => d.winners.length },
    { key: 'entrants', label: 'Entrants', align: 'right', render: (d) => formatCount(d.entrants) },
    { key: 'tickets', label: 'Tickets', align: 'right', render: (d) => formatCount(d.ticketsTotal) },
  ];

  return (
    <div className="flex flex-col gap-[clamp(14px,1.4vw,24px)]">
      <section className="grid grid-cols-1 gap-[inherit] sm:grid-cols-3" aria-label="The raffle">
        <div className="admin-card flex flex-col gap-3">
          <p className="admin-kicker">Status</p>
          <Toggle checked={raffle.open} disabled={saving.busy} onChange={(on) => void setOpen(on)}
            label={raffle.open ? 'Raffle open: fans can enter' : 'Raffle closed'} />
          <Field label="Closes at (optional)" help="Festival time. Fans see it in the app.">
            {(id) => (
              <div className="flex gap-2">
                <TextInput id={id} type="datetime-local" value={closesAt} onChange={(e) => setClosesAt(e.target.value)} />
                {closingChanged && <AdminButton variant="secondary" busy={saving.busy} onClick={() => void setOpen(raffle.open, fromDateTimeInput(closesAt))}>Save</AdminButton>}
              </div>
            )}
          </Field>
        </div>
        <div className="admin-card">
          <p className="admin-kicker">Entrants</p>
          <p className="admin-big mt-3 tabular-nums">{formatCount(raffle.entrants)}</p>
        </div>
        <div className="admin-card">
          <p className="admin-kicker">Tickets</p>
          <p className="admin-big admin-glow mt-3 tabular-nums">{formatCount(raffle.totalTickets)}</p>
          <p className="mt-2 text-[.8em] font-semibold text-mute">1 BP token = 1 ticket</p>
        </div>
      </section>

      <Card title="Prizes" actions={prizes.length > 0 && <AdminButton onClick={() => open(NEW)}>New prize</AdminButton>}>
        <div className={draft ? 'raffle-body editing' : 'raffle-body'}>
          <div className="min-w-0">
            {prizes.length ? (
              <>
                <PrizeGrid prizes={prizes} selected={typeof selected === 'number' ? selected : null}
                  canReorder={!dirty && !saving.busy} onOpen={(p) => open(p.id)} onMove={(a, b) => void move(a, b)} />
                <p className="mt-3 text-[.8em] text-mute">Drawn in this order, one winner for each piece. Drag a card, or use the arrows, to change it.</p>
              </>
            ) : selected !== NEW && (
              <EmptyState icon={<Icon name="raffle" size={28} />} text="No prizes yet. Every BP token a fan earns is a ticket for them."
                action={<AdminButton onClick={() => open(NEW)}>Add the first prize</AdminButton>} />
            )}
          </div>
          {draft && (
            <div className="admin-card raffle-side">
              <PrizeForm draft={draft} isNew={selected === NEW} dirty={dirty} imageUrl={original?.imageUrl ?? null} image={image}
                busy={saving.busy} error={saving.error} onChange={setDraft} onImage={chooseImage}
                onSave={() => void savePrize()} onCancel={() => { setSelected(null); setDraft(null); setImage(null); saving.setError(null); }}
                onDelete={() => void removePrize()} />
            </div>
          )}
        </div>
      </Card>

      <Card title="Draw">
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Seed (optional)">
            {(id) => <TextInput id={id} inputMode="numeric" value={seed} placeholder="e.g. 2027" className="admin-input max-w-56"
              onChange={(e) => setSeed(e.target.value)} />}
          </Field>
          <AdminButton className="raffle-draw-btn" busy={saving.busy && !draft} disabled={blocker != null || saving.busy} onClick={() => void draw()}>
            Draw winners
          </AdminButton>
        </div>
        <p className="mt-2 text-[.8em] text-mute">Empty seed: the server picks one. The same seed on the same entries gives the same winners.</p>
        <p className="mt-3 text-[.9em] text-mute">
          {blocker ?? `${unitsToDraw(prizes)} winners from ${formatCount(raffle.entrants)} entrants. A wallet wins one prize at most.`}
        </p>
        {!draft && saving.error && <p className="admin-field-error mt-2" role="alert">{saving.error}</p>}
      </Card>

      <Card title="Past draws">
        <Table columns={historyColumns} rows={draws} rowKey={(d) => d.id} onRowClick={(d) => setReveal({ draw: d, live: false })}
          initialSort={{ key: 'at', descending: true }}
          empty={<p className="text-[.9em] text-mute">No draws yet. Each one stays here, with its seed.</p>} />
      </Card>

      {reveal && (
        <DrawReveal draw={reveal.draw} prizes={prizes} live={reveal.live}
          onDownload={() => void download(reveal.draw)} onClose={() => setReveal(null)} />
      )}
    </div>
  );
}
