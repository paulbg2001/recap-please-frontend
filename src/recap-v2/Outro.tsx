// The end of the story: the cards to share, the playlist and next year. A normal scrolling section, not an overlay.
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { formatClock, plural } from '../lib/format';
import { shareStory } from '../share/share';
import { openInSpotifyUrl } from '../spotify/plan';
import { copyText, download } from './components/copy';
import { IdCard, Polaroid } from './components/parts';
import { cardText, playlist, shortHours, storyText } from './components/text';
import { drawCard, numberRows, type CardKind } from './export/shareCard';
import { isOn } from './flags';
import { useStory } from './story';
import { getPriorityAccess, getRecapSettings, sendEvent } from '../api';
import type { PriorityAccess, RecapSettings } from '../types';
import { read, write } from '../profile/localStore';
import { festivalInstant, NEXT_YEAR, yearOf } from './nextYear';
const STACK: CSSProperties[] = [
  { left: 0, top: '8%', transform: 'rotate(-8deg)' }, { left: '28%', top: 0, transform: 'rotate(4deg)' }, { left: '56%', top: '10%', transform: 'rotate(-3deg)' },
];

/** A button that tells what happened, right where it was tapped. */
function CopyButton({ text, label, done, className = 'v-pill' }: { text: string; label: string; done: string; className?: string }) {
  const [shown, setShown] = useState(label);
  return <button type="button" className={className} aria-live="polite" onClick={async () => setShown(await copyText(text) ? done : 'Copy blocked here')}>{shown}</button>;
}

function Countdown({ to, label }: { to: number; label: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const left = Math.max(0, Math.floor((to - now) / 1000));
  const pad = (n: number) => String(n).padStart(2, '0');
  const parts = [[String(Math.floor(left / 86_400)), 'DAYS'], [pad(Math.floor(left / 3600) % 24), 'HRS'], [pad(Math.floor(left / 60) % 60), 'MIN'], [pad(left % 60), 'SEC']];
  return (
    <div className="v-cd" role="timer" aria-label={`Countdown to ${label}`}>
      {parts.map(([value, label]) => <div key={label}><strong>{value}</strong><span>{label}</span></div>)}
    </div>
  );
}

type Card = { kind: CardKind; text: string; className: string; body: ReactNode };

function useCards(): Card[] {
  const { data, keepers, thumb, nickname, song } = useStory();
  const { festival, outroNumbers, festivalId, mainCharacter, songGuess, peak } = data;
  const extras = { song, nickname: festivalId?.nicknames[nickname % festivalId.nicknames.length] };
  const year = `BP ${festival.year}`;
  const foot = <div className="v-foot"><span>#RecapPlease</span><span>Costinești</span></div>;
  const isTwist = mainCharacter?.favourite && mainCharacter.favourite.name !== mainCharacter.mostFilmed.name;

  const cards: (Card | false | undefined | null | string)[] = [
    {
      kind: 'replay', className: 'v-c1', text: cardText.replay(data),
      body: (
        <>
          <div className="v-top"><span>RECAP, <span className="v-g">PLEASE!</span></span><span>{year}</span></div>
          <h4>Replay,<span>Please!</span></h4>
          <div className="v-stk">
            {keepers.slice(0, STACK.length).map((id, i) => <Polaroid key={id} thumb={thumb(id)} style={STACK[i]} />)}
          </div>
          <div className="v-nums">
            <div><strong>{shortHours(data.hoursAtStages)}</strong><span>at a stage</span></div>
            <div><strong>{outroNumbers.sets}</strong><span>{outroNumbers.sets === 1 ? 'set' : 'sets'} caught</span></div>
            <div><strong>{outroNumbers.latestOut}</strong><span>last one out</span></div>
          </div>
        </>
      ),
    },
    festivalId && {
      kind: 'id', className: 'v-c2', text: cardText.id(data, extras),
      body: <><div className="v-top"><span>FESTIVAL ID</span><span>{year}</span></div><IdCard id={festivalId} year={festival.year} full />{foot}</>,
    },
    song && songGuess && peak && {
      kind: 'song', className: 'v-c3', text: cardText.song(data, extras),
      body: (
        <>
          <div className="v-top"><span>SONG OF YOUR SUMMER</span><span>{year}</span></div>
          <div className="v-art" />
          <h4>{song}</h4>
          <p>{songGuess.artist} · filmed at {formatClock(peak.t)}{peak.stage && `, ${peak.stage}`} · {plural(peak.count, 'clip')}</p>
          <div className="v-eqb" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} />)}</div>
        </>
      ),
    },
    mainCharacter && {
      kind: 'main', className: 'v-c4', text: cardText.main(data),
      body: (
        <>
          <div className="v-top"><span>YOUR MAIN CHARACTER</span><span>{year}</span></div>
          <small>YOU FILMED THEM MOST</small>
          <h4 className={mainCharacter.mostFilmed.name.length > 6 ? 'v-long' : ''}>{mainCharacter.mostFilmed.name}</h4>
          <p>
            {plural(mainCharacter.mostFilmed.count, 'clip')}.
            {isTwist && ` ${mainCharacter.favouriteFrom === 'app' ? 'You' : 'The lineup'} said ${mainCharacter.favourite?.name} (${mainCharacter.favourite?.count}). Your camera disagreed.`}
          </p>
          {isTwist && <div className="v-stamp">Plot twist</div>}
          {foot}
        </>
      ),
    },
    {
      kind: 'numbers', className: 'v-c5', text: cardText.numbers(data),
      body: (
        <>
          <div className="v-top"><span>YOUR SUMMER IN NUMBERS</span><span>{year}</span></div>
          <dl>{numberRows(data).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          {foot}
        </>
      ),
    },
  ];
  return cards.filter((c): c is Card => !!c && typeof c === 'object');
}

/** Cards the fan doesn't want in their deck, remembered on this device for this recap. */
function useHidden(recapId: string): [string[], (kinds: string[]) => void] {
  const key = `recap:hidden:${recapId}`;
  const [hidden, setHidden] = useState(() => (read(key) ?? '').split(',').filter(Boolean));
  return [hidden, (kinds) => {
    setHidden(kinds);
    write(key, kinds.join());
  }];
}

function Deck({ onShared }: { onShared: () => void }) {
  const { recapId, data, keepers, thumb, nickname, song } = useStory();
  const [hidden, setHidden] = useHidden(recapId);
  const all = useCards();
  const left = all.filter((c) => !hidden.includes(c.kind));
  const cards = left.length ? left : all.slice(0, 1);
  const rail = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState<{ key: string; file: File } | null>(null);
  const [status, setStatus] = useState<{ key: string; text: string } | null>(null);
  const card = cards[Math.min(current, cards.length - 1)];
  const photos = keepers.slice(0, STACK.length).map((id) => thumb(id)?.src ?? null);
  const name = data.festivalId?.nicknames[nickname % data.festivalId.nicknames.length];
  const key = [card.kind, name?.name, song, ...photos].join('|');
  const file = ready?.key === key ? ready.file : null;
  const build = () => drawCard({ kind: card.kind, data, photos, nickname: name, song });

  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const seen = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) setNear(true); }, { rootMargin: '50%' });
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  // Drawn before the tap: phones open the share sheet only when the file is already there
  useEffect(() => {
    if (!near) return;
    let cancelled = false;
    build().then((made) => { if (!cancelled) setReady({ key, file: made }); }, () => { /* tried again on tap */ });
    return () => { cancelled = true; };
    // key holds everything the card is drawn from
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [near, key]);

  // Screen rects, not offsetLeft: that one counts from the outro section, so on a wide screen it lit a neighbour
  function fromMiddle(slide: Element) {
    const box = slide.getBoundingClientRect();
    const view = rail.current!.getBoundingClientRect();
    return box.left + box.width / 2 - (view.left + view.width / 2);
  }
  function mark() {
    const el = rail.current;
    if (!el) return;
    const distances = [...el.children].map((c) => Math.abs(fromMiddle(c)));
    setCurrent(distances.indexOf(Math.min(...distances)));
  }
  function go(step: -1 | 1) {
    const el = rail.current;
    const slide = el?.children[Math.max(0, Math.min(cards.length - 1, current + step))];
    if (el && slide) el.scrollBy({ left: fromMiddle(slide), behavior: 'smooth' });
  }
  function keys(e: KeyboardEvent) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    go(e.key === 'ArrowLeft' ? -1 : 1);
  }
  function tilt(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - .5;
    const y = (e.clientY - r.top) / r.height - .5;
    (e.currentTarget.firstElementChild as HTMLElement).style.transform = `rotateY(${x * 14}deg) rotateX(${-y * 14}deg)`;
  }
  const untilt = (e: PointerEvent<HTMLDivElement>) => { (e.currentTarget.firstElementChild as HTMLElement).style.transform = ''; };

  async function share() {
    try {
      const png = file ?? await build();
      const { outcome } = await shareStory(png, card.text);
      if (outcome === 'cancelled') return;
      if (outcome === 'fallback') download(png);
      else onShared();
      setStatus({ key, text: outcome === 'fallback' ? 'Image saved ✓' : 'Shared ✓' });
    } catch {
      setStatus({ key, text: 'Try again' });
    }
  }

  return (
    <div className="v-deck">
      <div className="v-dh">
        <h3>Your cards</h3>
        <div className="v-dnav">
          <button type="button" aria-label="Previous card" onClick={() => go(-1)}>←</button>
          <button type="button" aria-label="Next card" onClick={() => go(1)}>→</button>
        </div>
      </div>
      <div className="v-rail" ref={rail} tabIndex={0} role="group" aria-label="Your shareable cards" onScroll={mark} onKeyDown={keys}>
        {cards.map((c, i) => (
          <div key={c.kind} className={`v-slide ${c === card ? 'v-cur' : ''}`} onPointerMove={tilt} onPointerLeave={untilt} aria-label={`Card ${i + 1} of ${cards.length}`} role="group">
            <div className={`v-sc ${c.className}`}>{c.body}</div>
          </div>
        ))}
      </div>
      <div className="v-dots" aria-hidden="true">{cards.map((c) => <i key={c.kind} className={c === card ? 'v-on' : ''} />)}</div>
      <div className="v-acts">
        <button type="button" className="v-pill v-main" aria-live="polite" onClick={() => void share()}>{status?.key === key ? status.text : 'Share this card'}</button>
        <CopyButton text={storyText(data, { song, nickname: name })} label="Copy my story" done="Copied ✓" />
      </div>
      <div className="v-hide">
        {cards.length > 1 && <button type="button" onClick={() => setHidden([...hidden, card.kind])}>Hide this card</button>}
        {cards.length < all.length && <button type="button" onClick={() => setHidden([])}>Show hidden cards ({all.length - cards.length})</button>}
      </div>
    </div>
  );
}

/** What the organizer set for next year; the defaults until it loads, or if it can't. */
function useRecapSettings(): RecapSettings {
  const [settings, setSettings] = useState<RecapSettings>(NEXT_YEAR);
  useEffect(() => {
    let cancelled = false;
    getRecapSettings().then((s) => { if (!cancelled) setSettings(s); }, () => { /* the defaults stay */ });
    return () => { cancelled = true; };
  }, []);
  return settings;
}

/** The fan's own code; null without an account, or while the sale isn't announced. */
function usePriorityAccess(asked: boolean): PriorityAccess | null {
  const [access, setAccess] = useState<PriorityAccess | null>(null);
  useEffect(() => {
    if (!asked) return;
    let cancelled = false;
    getPriorityAccess().then((mine) => { if (!cancelled) setAccess(mine); }, () => { /* no code: nothing is promised */ });
    return () => { cancelled = true; };
  }, [asked]);
  return access;
}

/** "2027-01-14T12:00:00" → "14 January, 12:00". */
const saleTime = (at: string) => `${new Date(`${at.slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })}, ${at.slice(11, 16)}`;

type Props = { onShared: () => void; onReplay: () => void; onAgain?: () => void };

export function Outro({ onShared, onReplay, onAgain }: Props) {
  const { recapId, data, demo, shared, song, remembered } = useStory();
  const { days, sets, clips } = data.outroNumbers;
  const { name, year } = data.festival;
  const rows = playlist(data, song, remembered);
  const next = useRecapSettings();
  const nextYear = yearOf(next.nextGatesOpenAt) ?? year + 1;
  const where = [next.nextDates, next.location].filter(Boolean).join(' · ');
  const real = !demo && !shared;
  const priority = usePriorityAccess(real && (next.priorityAccess || isOn('recap.priorityAccess')));

  // The organizer sees, in /admin, how many fans were shown a code and how many went for tickets
  useEffect(() => {
    if (!priority || !real) return;
    const key = `recap:presale:${recapId}`;
    if (read(key)) return;
    write(key, '1');
    void sendEvent(recapId, 'PRESALE_SHOWN').catch(() => {});
  }, [priority, real, recapId]);
  const ticketsClicked = () => { if (real) void sendEvent(recapId, 'TICKETS_CLICK').catch(() => {}); };

  return (
    <section className="v-outro" data-outro aria-label="Outro, your replay">
      <div className="v-ow">
        <div className="v-oh">
          <span className="v-olbl">OUTRO</span>
          <h2>That's a <span className="v-g">wrap.</span></h2>
          <p>
            <b>{plural(days, 'day')} · {plural(sets, 'set')} · {plural(clips, 'clip')}.</b> One summer, rebuilt on your phone.
            Swipe your cards, keep the playlist, and bring someone next year.
          </p>
        </div>

        <Deck onShared={onShared} />

        <div className="v-pl v-glass">
          <h4>{name} {year} — <span className="v-g">Replay</span></h4>
          <ol>
            {rows.map((row) => (
              <li key={row.artist}>
                <a href={openInSpotifyUrl({ name: row.title.replace(' — ', ' '), spotifyArtistId: null, minutes: 0 })} target="_blank" rel="noreferrer" aria-label={`${row.title}, open in Spotify`}>{row.title}</a>
                <small>{row.note}</small>
              </li>
            ))}
          </ol>
          <CopyButton text={`${name} ${year}, Replay: ${rows.map((r) => r.title).join(' · ')}`} label="Copy playlist" done="Playlist copied ✓" />
        </div>

        <div className="v-nx">
          <b>Next year, you're coming.</b>
          {next.nextGatesOpenAt && <Countdown to={festivalInstant(next.nextGatesOpenAt)} label={`${name} ${nextYear}`} />}
          <p>
            {priority && (
              <><strong>Priority access unlocked: {priority.code}.</strong> {priority.used ? 'Already used. See you there. ' : `Buy ${nextYear} tickets from ${saleTime(priority.opensAt)}, 24h before everyone else, same price. A friend gets their own code with their own recap. `}</>
            )}
            {where && `${where}.`}
          </p>
          {next.ticketsUrl && (
            <a className="v-pill v-main" href={next.ticketsUrl} target="_blank" rel="noreferrer" onClick={ticketsClicked}>Get {nextYear} tickets</a>
          )}
          <CopyButton
            text={`Next year, you're coming. ${name} ${[next.nextDates, next.location].filter(Boolean).join(', ')}.${priority ? ' Make your recap and you get tickets 24h before everyone else.' : ''}`}
            label="Copy invite for a friend" done="Invite copied ✓"
          />
        </div>

        <div className="v-of">
          <button type="button" className="v-pill" onClick={onReplay}>↺ Replay from the start</button>
          {onAgain && <button type="button" className="v-pill" onClick={onAgain}>Make your own recap</button>}
          <small>Your clips never left your phone. Only time and place travelled.</small>
        </div>
      </div>
    </section>
  );
}
