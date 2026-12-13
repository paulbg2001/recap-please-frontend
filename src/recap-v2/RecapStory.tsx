// Recap, Please! v2: one continuous story, driven by scroll (docs/RECAP_PLEASE_UPGRADE.md).
// Full page, outside the 9:16 frame of the rest of the app: it scrolls the window itself.
import { useEffect, useMemo, useRef, useState, type FC } from 'react';
import { BpLogo } from '../ui/BpLogo';
import { reducedMotion } from '../ui/reducedMotion';
import type { FestivalCard, FestivalMap } from '../types';
import { cardOf } from './compute/festivalId';
import { footageFor } from './data/footage';
import { HomeButton } from './components/HomeButton';
import { LookAround } from './engine/LookAround';
import { StoryEngine } from './engine/StoryEngine';
import { Outro } from './Outro';
import { savedNickname, saveNickname } from './saved';
import { StoryContext, type Story, type Thumb } from './story';
import { buildTracks, HERO_WORLD, OUTRO_WORLD, type Track } from './tracks';
import { Film360 } from './tracks/Film360';
import type { RecapData, SquadMate } from './types';
import './recap.css';

const DEFAULT_KEEPERS = 5;
const INTRO_LINE_MS = 1500;
const INTRO_DELAY_MS = 300;
const INTRO_LINES = ['2,000 clips in your camera roll.', 'Zero story.', 'Until *now.*'];

/** Where the fan was, to come back to it from the profile. */
export type StoryPlace = { scroll: number; keepers?: string[]; song?: string | null; remembered?: boolean; answers?: Record<string, number>; vote?: string | null };

type Props = {
  recapId: string;
  data: RecapData;
  festivalMap: FestivalMap | null;
  thumbs: Thumb[];
  files: Map<string, File>;
  /** The names that run behind the title. */
  artists: string[];
  demo?: boolean;
  shared?: boolean;
  place?: StoryPlace;
  avatarUrl: string | null;
  onAnswer: (clipId: string, slotId: number) => void;
  /** The festival ID on screen, each time it changes. Missing when this isn't the fan's own recap. */
  onCard?: (card: FestivalCard) => void;
  /** The nickname the fan stopped at, when their profile knows it. */
  nicknameFrom?: number;
  /** Rejects when it didn't get through. */
  onVote: (artist: string) => Promise<void>;
  /** Their vote from another visit, if any. */
  savedVote: string | null;
  onShared: () => void;
  onProfile: (place: StoryPlace) => void;
  onHome: (place: StoryPlace) => void;
  onAgain?: () => void;
  onPickClips: () => void;
  squad: SquadMate[];
  onWave?: () => Promise<void>;
  waves: number;
  onAddFriend?: (name: string, link: string) => Promise<string | null>;
};

/** "You said X. *Camera said Y.*" → words, the starred ones green. */
function words(title: string): { word: string; green: boolean }[] {
  return title.split('*').flatMap((part, i) => part.split(' ').filter(Boolean).map((word) => ({ word, green: i % 2 === 1 })));
}

/** Kept on this device, for the next time this recap opens. */
function useNickname(recapId: string, count: number, from?: number): [number, () => void] {
  const [index, setIndex] = useState(() => from ?? savedNickname(recapId));
  return [index, () => {
    const next = (index + 1) % Math.max(1, count);
    setIndex(next);
    saveNickname(recapId, next);
  }];
}

export function RecapStory({ recapId, data, festivalMap, thumbs, files, artists, demo = false, shared = false, place, avatarUrl, onAnswer, onCard, nicknameFrom, onVote, savedVote, onShared, onProfile, onHome, onAgain, onPickClips, squad, onAddFriend, onWave, waves }: Props) {
  // An answer can change the numbers, but not the tracklist under the fan's feet
  const [tracks] = useState(() => buildTracks(data));
  const [question] = useState(data.unplacedClip);
  const [reduced] = useState(reducedMotion);
  const [look] = useState(() => new LookAround());
  const [keepers, setKeepers] = useState(() => place?.keepers ?? data.swipeCandidates.slice(0, DEFAULT_KEEPERS));
  const [song, setSong] = useState<string | null>(place?.song ?? null);
  const [remembered, setRemembered] = useState(place?.remembered ?? false);
  const [myVote, setMyVote] = useState<string | null>(place?.vote ?? null);
  const [nickname, reroll] = useNickname(recapId, data.festivalId?.nicknames.length ?? 0, nicknameFrom);
  const card = onCard && data.festivalId ? JSON.stringify(cardOf(data.festivalId, nickname, data.rawStats)) : null;
  // By what is on it: an answer, a reroll or the rank changes the card, a new render doesn't
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (card) onCard?.(JSON.parse(card) as FestivalCard); }, [card]);
  const [shown, setShown] = useState(-1);
  const [auto, setAuto] = useState(false);
  const [sound, setSound] = useState(false);
  const [intro, setIntro] = useState(!reduced && !place?.scroll);
  const [filmed, setFilmed] = useState(false);
  const film = footageFor(data.mainStage360);
  const pano = tracks.findIndex((t) => t.id === 'pano');

  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<StoryEngine | null>(null);

  useEffect(() => {
    if (!root.current || !canvas.current) return;
    window.scrollTo(0, place?.scroll ?? 0);
    const started = new StoryEngine(root.current, canvas.current, {
      worlds: [HERO_WORLD, ...tracks.map((t) => t.world), OUTRO_WORLD],
      phone: window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 700,
      reduced, look, onShown: setShown, onAuto: setAuto, onSound: setSound,
    });
    engine.current = started;
    return () => {
      engine.current = null;
      started.dispose();
    };
    // One engine per story: the rest never changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const byId = useMemo(() => new Map(thumbs.map((t) => [t.id, t])), [thumbs]);
  const story: Story = {
    recapId, data, festivalMap, demo, shared, files, look, reduced, filmed, keepers, setKeepers, question, song, setSong, remembered, setRemembered, nickname, reroll,
    squad, addFriend: onAddFriend, wave: onWave, waves, openToFriends: onShared, pickClips: onPickClips,
    thumb: (id) => (id === undefined ? undefined : byId.get(id)),
    answer: onAnswer,
    vote: myVote ?? savedVote,
    sendVote: async (artist) => { await onVote(artist); setMyVote(artist); },
  };

  const placeNow = (): StoryPlace => ({ scroll: window.scrollY, keepers, song, remembered, vote: myVote });

  function start(withSound: boolean) {
    setIntro(false);
    if (withSound) void engine.current?.play();
    engine.current?.setAuto(true);
  }

  return (
    <StoryContext value={story}>
      <div className="rv2" ref={root}>
        <canvas ref={canvas} className="v-gl" aria-hidden="true" />
        {film && (
          <Film360
            src={film.src} front={film.front} look={look} reduced={reduced} shown={filmed} onShow={setFilmed}
            near={shown >= 0 && Math.abs(shown - pano) <= 1} active={shown === pano}
          />
        )}
        <div className="v-grain" />
        <div className="v-vig" />
        <div className="v-segs" aria-hidden="true">{[...tracks, null].map((_, i) => <i key={i}><b data-bar /></i>)}</div>

        <header>
          <div className="v-brand">
            <BpLogo className="v-bp" label="BP. Back to the start" onClick={() => engine.current?.scrollTo(0)} />
            <button type="button" className="v-mark" aria-label="Recap, Please! Back to the start" onClick={() => engine.current?.scrollTo(0)}>
              RECAP, <span className="v-g">PLEASE!</span>
            </button>
          </div>
          <div className="v-ctl">
            <HomeButton onClick={() => onHome(placeNow())} />
            <button type="button" className="v-pill" aria-pressed={auto} aria-label="Autoplay" data-auto onClick={() => engine.current?.toggleAuto()}>
              <svg width="10" height="12" viewBox="0 0 10 12" aria-hidden="true"><path d={auto ? 'M0 0h3v12H0zM7 0h3v12H7z' : 'M0 0l10 6-10 6z'} fill="currentColor" /></svg>
              <span className="v-lbl">{auto ? 'Pause' : 'Autoplay'}</span>
            </button>
            <button type="button" className="v-pill" aria-pressed={sound} aria-label="Sound" onClick={() => engine.current?.toggleSound()}>
              <span className="v-eq" aria-hidden="true"><i /><i /><i /></span><span className="v-lbl">Sound</span>
            </button>
            <button type="button" className="v-pill v-me" aria-label="My Profile" onClick={() => onProfile(placeNow())}>
              {avatarUrl
                ? <img src={avatarUrl} alt="" />
                : <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="4.5" r="3.5" fill="currentColor" /><path d="M1 16a7 6 0 0 1 14 0z" fill="currentColor" /></svg>}
            </button>
          </div>
        </header>

        {intro && <IntroLines onDone={() => setIntro(false)} />}

        <main>
          <section className="v-hero" data-hero aria-label="Recap, Please!">
            <Marquee artists={artists} />
            <div>
              <div className="v-k">{data.festival.name} {data.festival.year} · Costinești</div>
              <h1>Recap,<span>Please!</span></h1>
              <p>
                {shared
                  ? 'Someone sent you their festival, rebuilt from their clips. Scroll, and ride every set they caught.'
                  : "Your festival, rebuilt from your own clips. Don't tap. Scroll, and ride every set you caught."}
              </p>
              <small>{shared ? 'Their' : 'Your'} clips never leave {shared ? 'their' : 'your'} phone. Only time + place travel.</small>
              <div className="v-go">
                <button type="button" className="v-pill v-main" onClick={() => start(true)}>▶ Start with sound</button>
                <button type="button" className="v-pill" onClick={() => start(false)}>Without sound</button>
              </div>
            </div>
            <div className="v-cue" aria-hidden="true">scroll<i /></div>
          </section>
          {tracks.map((t, i) => <section key={t.id} className="v-chap" data-chapter aria-label={`Track ${i + 1}: ${t.label}`} />)}
          <Outro onShared={onShared} onReplay={() => engine.current?.scrollTo(0)} onAgain={onAgain} />
        </main>

        <div className="v-stage">
          {tracks.map((t, i) => <TrackOverlay key={t.id} track={t} number={i + 1} Widget={t.Widget} active={i === shown} />)}
        </div>

        <nav className="v-idx" aria-label="Tracks">
          {[...tracks.map((t, i) => `${String(i + 1).padStart(2, '0')} · ${t.label}`), 'Outro'].map((label, i) => (
            <button key={label} type="button" data-link onClick={() => engine.current?.scrollToTrack(i)}><span>{label}</span><i /></button>
          ))}
        </nav>
        {demo && <div className="v-demo">Demo data. In your own recap it comes from your clips.</div>}
      </div>
    </StoryContext>
  );
}

function TrackOverlay({ track, number, Widget, active }: { track: Track; number: number; Widget: FC<{ active: boolean }>; active: boolean }) {
  return (
    <article className="v-ch" data-track aria-label={`Track ${String(number).padStart(2, '0')} · ${track.label}`}>
      <div className="v-tx">
        <div className="v-n"><b>{String(number).padStart(2, '0')}</b>{track.label}</div>
        <h2>
          {words(track.title).map(({ word, green }, i) => (
            <span key={i}><span className="v-w">{green ? <em>{word}</em> : word}</span>{' '}</span>
          ))}
        </h2>
        <p>{track.body}</p>
      </div>
      <div className="v-vx"><Widget active={active} /></div>
    </article>
  );
}

/** Each row twice, so that the loop has no seam. */
function Marquee({ artists }: { artists: string[] }) {
  const rows = [artists, [...artists].reverse(), artists.slice(Math.floor(artists.length / 2)).concat(artists)];
  return (
    <div className="v-marq" aria-hidden="true">
      {rows.map((row, i) => <div key={i}>{[...row, ...row].join(' · ')} ·&nbsp;</div>)}
    </div>
  );
}

function IntroLines({ onDone }: { onDone: () => void }) {
  const [line, setLine] = useState(-1);
  const gone = line >= INTRO_LINES.length;
  useEffect(() => {
    const timer = setTimeout(() => (gone ? onDone() : setLine(line + 1)), line < 0 ? INTRO_DELAY_MS : INTRO_LINE_MS);
    return () => clearTimeout(timer);
  }, [line, gone, onDone]);
  return (
    <div className={`v-intro ${gone ? 'v-gone' : ''}`}>
      {INTRO_LINES.map((text, i) => (
        <p key={text} className={i === line ? 'v-on' : ''}>
          {words(text).map(({ word, green }, j) => <span key={j} className={green ? 'v-g' : ''}>{word} </span>)}
        </p>
      ))}
      <button type="button" className="v-introskip" onClick={onDone}>Skip intro →</button>
    </div>
  );
}
