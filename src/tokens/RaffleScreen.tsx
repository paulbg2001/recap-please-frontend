// /tokens/raffle (M8): the prizes, the fan's tickets and odds, and entering. The email is sent, never kept.
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ApiError, enterRaffle, getRaffle, getStages, getWallet } from '../api';
import type { Raffle, Stage, Wallet } from '../types';
import { BpLogo } from '../ui/BpLogo';
import { Button } from '../ui/Button';
import { confetti } from '../ui/confetti';
import { Display } from '../ui/Display';
import { Sheet } from '../ui/Sheet';
import { Tag } from '../ui/Tag';
import { toast } from '../ui/toastStore';
import { useCountUp } from '../ui/useCountUp';
import { byDistance, distanceLabel, doneToday, isEmail, metersTo, oneIn, tokenPlaces } from './rules';
import { useGrantedPosition } from './useLocation';
import { useKeyboardInset } from './useKeyboardInset';
import { walletId } from './wallet';
import './tokens.css';

/** Until the festival publishes its rules page. */
const RULES_URL: string = import.meta.env.VITE_RAFFLE_RULES_URL ?? '';
const NEAREST = 3;

const CLOSED = 'The raffle is closed. Winners are drawn on the last night.';
const NO_TOKENS = 'Earn your first tokens at an activation, then come back.';

function errorMessage(e: unknown): string {
  if (!(e instanceof ApiError)) return 'Something broke. Try again.';
  if (e.code === 'RAFFLE_CLOSED') return CLOSED;
  if (e.code === 'NO_TOKENS') return NO_TOKENS;
  if (e.code === 'NETWORK') return 'No signal. Try again.';
  if (e.status === 401) return 'Your session ended. Log in again.';
  if (e.status === 403) return 'These tokens are linked to another account. Log in with it to enter.';
  return 'Something broke. Try again.';
}

export function RaffleScreen() {
  const [id] = useState(walletId);
  const [raffle, setRaffle] = useState<Raffle | null>(null);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [places, setPlaces] = useState<Stage[]>([]);
  const [failed, setFailed] = useState(false);
  const [form, setForm] = useState(false);
  const [me] = useGrantedPosition();
  const [now] = useState(() => new Date());
  const tickets = useCountUp(wallet?.total ?? 0);

  const load = useCallback(() => {
    getRaffle().then(setRaffle, () => setFailed(true));
    getWallet(id).then(setWallet, () => setFailed(true));
    getStages().then((all) => setPlaces(tokenPlaces(all)), () => { /* the raffle works without the stops */ });
  }, [id]);

  useEffect(load, [load]);

  const close = useCallback(() => setForm(false), []);

  const entered = (updated: Wallet) => {
    setWallet(updated);
    close();
    toast("You're in. Every new token counts.");
    const frame = document.querySelector<HTMLElement>('[data-app-frame]');
    if (frame) confetti(frame.clientWidth / 2, frame.clientHeight / 2, 60);
    getRaffle().then(setRaffle, () => { /* the old totals are close enough */ });
  };


  const todo = byDistance(places.filter((p) => !doneToday(wallet, p.id, now)), me).slice(0, NEAREST);
  const inRaffle = wallet?.raffle.entered ?? false;
  const odds = raffle && wallet ? oneIn(wallet.total, raffle.totalTickets, inRaffle) : null;
  const share = odds ? 100 / odds : 0;

  return (
    <div className="tk">
      <div className="tk-raffle">
        <a className="linkbtn tk-back" href="/tokens">‹ Tokens</a>
        <BpLogo className="tk-logo" />
        <header className="tk-head">
          <p className="kicker">Raffle</p>
          <Display as="h1" className="tk-title">Win <span className="text-green">prizes</span></Display>
          {raffle && !raffle.open && <Tag>Drawing soon</Tag>}
        </header>

        {failed && (
          <div className="tk-empty">
            <p>No signal. Your tokens are safe.</p>
            <Button variant="glass" onClick={() => { setFailed(false); load(); }}>Try again</Button>
          </div>
        )}

        {raffle?.prizes.length === 0 && <p className="tk-empty">The prizes are on their way.</p>}
        {raffle?.prizes.map((prize) => (
          <article key={prize.id} className="tk-prize-card">
            {prize.imageUrl && <img src={prize.imageUrl} alt="" />}
            <div>
              {prize.sponsor && <p className="kicker">{prize.sponsor}</p>}
              <Display as="h2">{prize.name}</Display>
              {prize.description && <p>{prize.description}</p>}
              <em>× {prize.quantity}</em>
            </div>
          </article>
        ))}

        {wallet && (
          <section className="tk-tickets">
            <p>You have</p>
            <Display as="h2" className="tk-total">{tickets}</Display>
            <p>{wallet.total === 1 ? 'ticket' : 'tickets'}</p>
            <div className="tk-bar" aria-hidden="true"><i style={{ transform: `scaleX(${Math.min(1, share / 100)})` }} /></div>
            <p className="tk-sub">1 token = 1 ticket. More tokens, better odds.</p>
            {odds !== null && <p className="tk-odds">About 1 in {odds}</p>}
          </section>
        )}

        {raffle && wallet && (
          <section className="tk-action">
            {inRaffle ? <Button disabled>You're in ✓</Button>
              : !raffle.open ? <p className="tk-msg">{CLOSED}</p>
              : wallet.total === 0 ? (
                <>
                  <p className="tk-msg">{NO_TOKENS}</p>
                  <a className="btn tk-link" href="/tokens">Show me the map</a>
                </>
              ) : <Button onClick={() => setForm(true)}>Enter the raffle</Button>}
          </section>
        )}

        {todo.length > 0 && (
          <section className="tk-more">
            <p className="kicker">Earn more</p>
            {todo.map((place) => (
              <a key={place.id} className="tk-row" href="/tokens">
                <span>
                  <b>{place.name}</b>
                  <small>{[me && distanceLabel(metersTo(me, place)), place.sponsor].filter(Boolean).join(' · ')}</small>
                </span>
                <em>+{place.tokens}</em>
              </a>
            ))}
            <a className="linkbtn tk-maplink" href="/tokens">See the map</a>
          </section>
        )}
      </div>

      {form && (
        <Sheet label="Enter the raffle" onClose={close}>
          <EntryForm wallet={id} onEntered={entered} />
        </Sheet>
      )}
    </div>
  );
}

function EntryForm({ wallet, onEntered }: { wallet: string; onEntered: (wallet: Wallet) => void }) {
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<{ text: string; noTokens: boolean } | null>(null);
  const keyboard = useKeyboardInset();
  const badEmail = tried && !isEmail(email);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!isEmail(email) || !consent) return;
    setBusy(true);
    setProblem(null);
    try {
      onEntered(await enterRaffle(wallet, email.trim()));
    } catch (error) {
      setProblem({ text: errorMessage(error), noTokens: error instanceof ApiError && error.code === 'NO_TOKENS' });
      setBusy(false);
    }
  };

  return (
    // The padding lifts the fields above the phone's keyboard, which covers the bottom of the sheet
    <form className="tk-sheet" style={{ paddingBottom: keyboard }} onSubmit={submit} noValidate>
      <Display as="h2" className="tk-name">Enter the raffle</Display>
      <input type="email" className="tk-input" placeholder="Your email" aria-label="Email" autoComplete="email" maxLength={254}
        value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={badEmail} />
      {badEmail && <p className="tk-field-error" role="alert">That doesn't look like an email.</p>}
      <label className="tk-consent">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>Enter me in the Beach, Please! 2026 raffle. You'll only email me if I win.</span>
      </label>
      {tried && !consent && <p className="tk-field-error" role="alert">Tick the box to enter.</p>}
      {RULES_URL
        ? <a className="linkbtn" href={RULES_URL} target="_blank" rel="noreferrer">Raffle rules</a>
        : <p className="tk-rules">One entry per wallet. Every token is a ticket, drawn on the last night. Winners are contacted by email.</p>}
      {problem && <p className="tk-msg" role="alert">{problem.text}</p>}
      {problem?.noTokens && <a className="btn tk-link" href="/tokens">Show me the map</a>}
      <Button type="submit" disabled={busy}>{busy ? 'Entering…' : "I'm in"}</Button>
    </form>
  );
}
