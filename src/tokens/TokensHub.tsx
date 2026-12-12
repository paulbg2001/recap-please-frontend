// /tokens (M5): where to earn BP tokens, "snap to earn" on the spot, and the wallet. The photo stays on the phone.
import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { ApiError, checkin, getFestivalMap, getStages, getWallet } from '../api';
import type { FestivalMap, Stage, Wallet } from '../types';
import { BpLogo } from '../ui/BpLogo';
import { Button } from '../ui/Button';
import { buzz } from '../ui/buzz';
import { confetti } from '../ui/confetti';
import { Display } from '../ui/Display';
import { Sheet } from '../ui/Sheet';
import { toast } from '../ui/toastStore';
import { useCountUp } from '../ui/useCountUp';
import { byDistance, distanceLabel, doneToday, isOpen, metersTo, resultMessage, tokenPlaces } from './rules';
import { thumbnail } from './thumbnail';
import { TokensMap, type MapFocus } from './TokensMap';
import { locate, useGrantedPosition, type Position } from './useLocation';
import { polaroids, savePolaroid, shotKey, storageWorks, walletId } from './wallet';
import './tokens.css';

type Opened = {
  place: Stage;
  /** What happened on the last try; null before one. */
  message: string | null;
  /** Location was refused: explain why we need it and how to allow it. */
  noLocation?: boolean;
  tooFar?: boolean;
};

type Prize = { place: string; tokens: number; photo: string | null };

/** How long the polaroid stays before it leaves on its own. */
const PRIZE_MS = 3500;

function errorMessage(e: unknown): string {
  if (!(e instanceof ApiError)) return 'Something broke. Try again.';
  if (e.status === 429) return 'Too many tries. Wait a minute.';
  if (e.status === 401) return 'Your session ended. Log in again.';
  return e.code === 'NETWORK' ? 'No signal. Try again.' : 'Something broke. Try again.';
}

export function TokensHub() {
  const [id] = useState(walletId);
  const [privateMode] = useState(() => !storageWorks());
  const [places, setPlaces] = useState<Stage[] | null>(null);
  const [map, setMap] = useState<FestivalMap | null>(null);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState<'stops' | 'mine'>('stops');
  const [open, setOpen] = useState<Opened | null>(null);
  const [busy, setBusy] = useState(false);
  const [prize, setPrize] = useState<Prize | null>(null);
  const [focus, setFocus] = useState<MapFocus | null>(null);
  const [me, setMe] = useGrantedPosition();
  const [now, setNow] = useState(() => new Date());
  const camera = useRef<HTMLInputElement>(null);
  // The fix asked for when the camera opened, waiting for the photo
  const pending = useRef<{ place: Stage; position: Promise<Position> } | null>(null);
  const total = useCountUp(wallet?.total ?? 0);

  const load = useCallback(() => {
    getStages().then((all) => setPlaces(tokenPlaces(all)), () => setFailed(true));
    getWallet(id).then(setWallet, () => setFailed(true));
    getFestivalMap().then(setMap, () => { /* the list works without it */ });
  }, [id]);

  useEffect(load, [load]);

  // Opening hours and "done today" change while the screen is open
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!prize) return;
    const timer = setTimeout(() => setPrize(null), PRIZE_MS);
    return () => clearTimeout(timer);
  }, [prize]);

  const close = useCallback(() => setOpen(null), []);
  const show = (place: Stage) => setOpen({ place, message: null });

  const snap = (place: Stage) => {
    // Both start inside the tap: browsers only open a camera from a user gesture
    const position = locate();
    position.catch(() => { /* read after the photo */ });
    pending.current = { place, position };
    show(place);
    camera.current?.click();
  };

  const onPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';   // the same file can be picked again
    const current = pending.current;
    pending.current = null;
    if (!file || !current) return;
    const { place } = current;
    setBusy(true);
    try {
      let position: Position;
      try {
        position = await current.position;
      } catch (error) {
        const denied = (error as Partial<GeolocationPositionError>).code === 1;
        setOpen({ place, noLocation: denied, message: denied ? null : "Couldn't find you. Step outside and try again." });
        return;
      }
      setMe(position);
      const photo = await thumbnail(file);
      const result = await checkin({ walletId: id, placeId: place.id, lat: position.lat, lng: position.lng, accuracyMeters: position.accuracy });
      setWallet(result.wallet);
      setNow(new Date());
      if (result.status !== 'OK') {
        setOpen({ place, message: resultMessage(result, place), tooFar: result.status === 'TOO_FAR' });
        return;
      }
      const item = result.wallet.items.findLast((i) => i.placeId === place.id);
      if (item && photo) savePolaroid(shotKey(place.id, item.at), photo);
      setOpen(null);
      setPrize({ place: place.name, tokens: result.tokens, photo });
      buzz([30, 60, 30]);
      const frame = document.querySelector<HTMLElement>('[data-app-frame]');
      if (frame) confetti(frame.clientWidth / 2, frame.clientHeight / 3, 120);
      toast(resultMessage(result, place));
    } catch (error) {
      setOpen({ place, message: errorMessage(error) });
    } finally {
      setBusy(false);
    }
  };

  const showOnMap = (place: Stage) => {
    // Halfway between the fan and the place, so that both are in view
    setFocus({ lat: me ? (me.lat + place.lat) / 2 : place.lat, lng: me ? (me.lng + place.lng) / 2 : place.lng, key: Date.now() });
    close();
  };

  const sorted = byDistance(places ?? [], me);
  const shots = polaroids();

  return (
    <div className="tk">
      <header className="tk-top">
        <a className="linkbtn tk-back" href="/">‹ Home</a>
        <BpLogo className="tk-logo" />
        <p className="kicker">Your BP tokens</p>
        <Display as="h1" className="tk-total">{total}</Display>
        <p className="tk-sub">
          Win prizes: every token is a raffle ticket.{' '}
          <a className="linkbtn tk-inline" href="/tokens/raffle">Raffle</a>
        </p>
        {privateMode && <p className="tk-warn">Private mode: your tokens stay only until you close this tab.</p>}
      </header>

      {map && places && <TokensMap map={map} places={places} wallet={wallet} now={now} me={me} focus={focus} onPick={show} />}

      <div className="tk-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'stops'} onClick={() => setTab('stops')}>Stops</button>
        <button type="button" role="tab" aria-selected={tab === 'mine'} onClick={() => setTab('mine')}>My tokens</button>
      </div>

      <div className="tk-list">
        {failed && <div className="tk-empty"><p>No signal. Your tokens are safe.</p><Button variant="glass" onClick={() => { setFailed(false); load(); }}>Try again</Button></div>}
        {tab === 'stops' && places?.length === 0 && <p className="tk-empty">No stops yet. Check back at the festival.</p>}
        {tab === 'stops' && sorted.map((place) => {
          const done = doneToday(wallet, place.id, now);
          const closed = !isOpen(place, now);
          return (
            <button key={place.id} type="button" className={`tk-row ${closed ? 'closed' : ''}`} onClick={() => show(place)}>
              <span>
                <b>{place.name}</b>
                <small>{[closed && `Opens at ${place.opensAt}`, me && distanceLabel(metersTo(me, place)), place.sponsor].filter(Boolean).join(' · ')}</small>
              </span>
              <em>{done ? '✓ ' : ''}+{place.tokens}</em>
            </button>
          );
        })}
        {tab === 'mine' && wallet?.items.length === 0 && <p className="tk-empty">Nothing yet. Go snap your first stop.</p>}
        {tab === 'mine' && wallet && wallet.items.length > 0 && (
          <ul className="tk-history">
            {[...wallet.items].reverse().map((item) => {
              const key = shotKey(item.placeId, item.at);
              return (
                <li key={key} className="tk-polaroid">
                  {shots[key] ? <img src={shots[key]} alt="" /> : <div className="tk-blank" />}
                  <b>{item.place}</b>
                  <small>Night {item.night} · {item.at.slice(11, 16)} · +{item.tokens}</small>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={onPhoto} />

      {open && (
        <Sheet label={open.place.name} onClose={close}>
          <div className="tk-sheet">
            {open.place.sponsor && <p className="kicker">{open.place.sponsor}</p>}
            <Display as="h2" className="tk-name">{open.place.name}</Display>
            {open.place.description && <p className="sub">{open.place.description}</p>}
            <p className="tk-facts">
              <b>+{open.place.tokens} tokens</b>
              {open.place.opensAt && <span>{open.place.opensAt}–{open.place.closesAt}</span>}
              {me && <span>{distanceLabel(metersTo(me, open.place))}</span>}
            </p>
            {open.message && <p className="tk-msg" role="alert">{open.message}</p>}
            {open.noLocation && (
              <div className="tk-msg" role="alert">
                <p>We check you're at the stand. Your location isn't stored.</p>
                <p>iPhone: Settings → Privacy &amp; Security → Location Services → Safari → While Using.</p>
                <p>Android: tap the lock next to the address → Permissions → Location → Allow.</p>
              </div>
            )}
            {open.tooFar && <Button variant="glass" onClick={() => showOnMap(open.place)}>Show me on the map</Button>}
            <Button onClick={() => snap(open.place)} disabled={busy}>{busy ? 'Checking…' : "I'm here · snap to earn"}</Button>
          </div>
        </Sheet>
      )}

      {prize && (
        <button type="button" className="tk-prize" onClick={() => setPrize(null)} aria-label="Close">
          <span className="tk-fly">+{prize.tokens}</span>
          <span className="tk-polaroid">
            {prize.photo ? <img src={prize.photo} alt="" /> : <span className="tk-blank" />}
            <b>{prize.place}</b>
          </span>
        </button>
      )}
    </div>
  );
}
