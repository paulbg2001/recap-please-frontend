// Routing and the flow state machine (C, task C3). Owned by C: others don't edit this file.
//
//   intro ─tap─▶ prep ─files─▶ loading ─▶ [ambiguous ─▶ building] ─▶ story
//     ▲            │cancel        │error                    │error
//     └────────────┴──────────────┴──────▶ error ◀──────────┘
//   intro ─demo─▶ loading (no photos) ─▶ story on mockRecap
//   /recap/{id} (or /r/{id} in dev) ─▶ getRecap ─▶ story, opened on the last slide
//   top menu on these three: intro (Recap) ◀─▶ points (placeholder) ◀─▶ account (simulated login, N6)
//   ?check: after loading, the C1 check screen (what was read + timings) instead of the story
//   /admin (C4): the organizer dashboard
import { useEffect, useRef, useState } from 'react';
import { ApiError, createRecap, getLineup, getRecap, match } from './api';
import { recapRequest } from './account/accounts';
import { Login } from './account/Login';
import { Profile } from './account/Profile';
import { AdminPage } from './admin/AdminPage';
import { mockRecap, mockShots } from './mockRecap';
import { TopNav, type Section } from './nav/TopNav';
import { PointsSoon } from './points/PointsSoon';
import { Prep } from './story/screens/Prep';
import { Intro } from './story/screens/Intro';
import { SLIDES } from './story/slides';
import { StoryPlayer } from './story/StoryPlayer';
import type { DemoAccount, PhotoMatch, PhotoPoint, Recap, Shot } from './types';
import { AppFrame } from './ui/AppFrame';
import { toast } from './ui/toastStore';
import { Ambiguous } from './upload/Ambiguous';
import { FlowError, type FlowErrorKind } from './upload/FlowError';
import { Loading } from './upload/Loading';
import { pickPhotos, PREP_LINE_MS, PREP_LINES, type Picking } from './upload/pickPhotos';
import { warmUpLarge } from './upload/readShot';
import { ShotsCheck } from './upload/ShotsCheck';
import { getLastReport } from './upload/timing';

type Screen =
  | { name: 'intro' }
  | { name: 'account' }
  | { name: 'points' }
  | { name: 'prep' }
  | { name: 'loading' }
  | { name: 'ambiguous'; questions: PhotoMatch[] }
  | { name: 'building' }
  | { name: 'opening' }
  | { name: 'story'; initialSlide: number }
  | { name: 'check' }
  | { name: 'error'; kind: FlowErrorKind };

/** More questions than this and the fan gives up: the remaining ambiguous photos are left out. */
const MAX_QUESTIONS = 5;
const SECTIONS: Partial<Record<Screen['name'], Section>> = { intro: 'recap', points: 'points', account: 'account' };
const SECTION_SCREENS: Record<Section, Screen> = { recap: { name: 'intro' }, points: { name: 'points' }, account: { name: 'account' } };
const DEMO_ARTISTS = [...new Set(mockRecap.concerts.map((c) => c.slot.artist))];

/** /recap/{id}, or /r/{id} where the frontend serves it itself (dev). In production /r/* is the backend's share page (A6). */
function recapIdFromPath(): string | null {
  return /^\/(?:recap|r)\/([A-Za-z0-9_-]+)\/?$/.exec(location.pathname)?.[1] ?? null;
}

const CHECK_MODE = new URLSearchParams(location.search).has('check');

/** /admin is the organizer dashboard (C4), full width; everything else is the fan app. */
export function App() {
  return /^\/admin\/?$/.test(location.pathname) ? <AdminPage /> : <FanApp />;
}

function FanApp() {
  const sharedId = recapIdFromPath();
  const [screen, setScreen] = useState<Screen>(sharedId ? { name: 'opening' } : { name: 'intro' });
  const [artists, setArtists] = useState(DEMO_ARTISTS);
  const [shareStats, setShareStats] = useState(true);
  // null = guest. Kept in memory only: a refresh signs out
  const [account, setAccount] = useState<DemoAccount | null>(null);
  const [prepLine, setPrepLine] = useState(0);
  const [files, setFiles] = useState<File[]>([]);
  const [points, setPoints] = useState<PhotoPoint[]>([]);
  const [shots, setShots] = useState<Shot[]>([]);
  const [recap, setRecap] = useState<Recap | null>(null);
  const [sets, setSets] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const picking = useRef<Picking | null>(null);
  const questions = useRef<PhotoMatch[]>([]);
  // A new pick or a restart makes answers from an older one land nowhere
  const run = useRef(0);

  useEffect(() => {
    getLineup().then(
      (slots) => { if (slots.length) setArtists([...new Set(slots.map((s) => s.artist))]); },
      () => { /* the intro keeps the demo names */ },
    );
  }, []);

  useEffect(() => {
    if (!sharedId) return;
    getRecap(sharedId).then(
      (saved) => {
        setRecap(saved);
        setShots([]);
        setScreen({ name: 'story', initialSlide: SLIDES.length - 1 });
      },
      (e: unknown) => setScreen({ name: 'error', kind: e instanceof ApiError && e.status === 404 ? 'MISSING' : 'NETWORK' }),
    );
  }, [sharedId]);

  useEffect(() => {
    if (screen.name !== 'prep') return;
    const timer = setInterval(() => setPrepLine((i) => Math.min(i + 1, PREP_LINES.length - 1)), PREP_LINE_MS);
    return () => clearInterval(timer);
  }, [screen.name]);

  const fail = (kind: FlowErrorKind) => {
    run.current++;
    setScreen({ name: 'error', kind });
  };

  const backToIntro = () => {
    run.current++;
    picking.current?.cancel();
    if (location.pathname !== '/') history.replaceState(null, '', '/');
    setScreen({ name: 'intro' });
  };

  const startLoading = (picked: File[]) => {
    run.current++;
    questions.current = [];
    setFiles(picked);
    setPoints([]);
    setShots([]);
    setRecap(null);
    setSets(null);
    setReady(false);
    setScreen({ name: 'loading' });
  };

  /** POST /api/recaps. Until A3 lands, a 404 falls back to mockRecap so the story can still be checked. */
  const buildRecap = async (photos: PhotoPoint[], choices: Record<string, number>, current: number): Promise<boolean> => {
    try {
      const saved = await createRecap(recapRequest(photos, choices, shareStats, account));
      if (run.current !== current) return false;
      setRecap(saved);
      setSets(saved.concerts.length);
      history.replaceState(null, '', `/recap/${saved.id}`);
      return true;
    } catch (e) {
      if (run.current !== current) return false;
      if (e instanceof ApiError && e.code === 'NO_CONCERTS') fail('NO_CONCERTS');
      else if (e instanceof ApiError && e.code === 'NETWORK') fail('NETWORK');
      else if (e instanceof ApiError && e.status === 404) {
        toast('Recaps API not ready yet: demo recap');
        setRecap(mockRecap);
        setSets(mockRecap.concerts.length);
        return true;
      } else fail('UNKNOWN');
      return false;
    }
  };

  /** Match first: it finds the photos the fan has to place. The recap is built right away when there are none. */
  const matchAndBuild = async (read: PhotoPoint[]) => {
    const current = run.current;
    if (!read.some((p) => p.takenAt)) return fail('NO_DATE');
    try {
      const result = await match(read);
      if (run.current !== current) return;
      const ambiguous = result.photos
        .filter((p) => p.status === 'AMBIGUOUS' && p.candidates.length > 1)
        .slice(0, MAX_QUESTIONS);
      if (!result.concerts.length && !ambiguous.length) return fail('NO_CONCERTS');
      if (ambiguous.length) {
        questions.current = ambiguous;
        setSets(result.concerts.length || null);
        setReady(true);
        return;
      }
    } catch (e) {
      if (run.current !== current) return;
      if (e instanceof ApiError && e.code === 'NETWORK') return fail('NETWORK');
      // Any other match error: skip the questions, the recap does its own matching
    }
    if (await buildRecap(read, {}, current)) setReady(true);
  };

  const onPick = () => {
    setPrepLine(0);
    setScreen({ name: 'prep' });   // before the picker opens, so it's already there when the picker closes
    const current = pickPhotos();
    picking.current = current;
    void current.files.then((picked) => {
      if (picking.current !== current) return;
      picking.current = null;
      if (picked) startLoading(picked);
      else setScreen({ name: 'intro' });
    });
  };

  const onDemo = () => {
    startLoading([]);
    setRecap(mockRecap);
    setShots(mockShots);
    setSets(mockRecap.concerts.length);
    setReady(true);
  };

  const onRead = (read: PhotoPoint[], readShots: Shot[]) => {
    setPoints(read);
    setShots(readShots);
    void matchAndBuild(read);
  };

  const onLoaded = () => {
    void warmUpLarge(files, shots, (big) => setShots((all) => all.map((s) => (s.id === big.id ? big : s))));
    if (CHECK_MODE && files.length) setScreen({ name: 'check' });
    else if (questions.current.length) setScreen({ name: 'ambiguous', questions: questions.current });
    else setScreen({ name: 'story', initialSlide: 0 });
  };

  const onAnswered = async (choices: Record<string, number>) => {
    const current = ++run.current;
    setScreen({ name: 'building' });
    if (await buildRecap(points, choices, current)) setScreen({ name: 'story', initialSlide: 0 });
  };

  const onErrorAction = () => {
    // A lost signal keeps the photos already read: try again with them
    if (screen.name === 'error' && screen.kind === 'NETWORK' && points.length) {
      const current = ++run.current;
      setScreen({ name: 'building' });
      void buildRecap(points, {}, current).then((ok) => { if (ok) setScreen({ name: 'story', initialSlide: 0 }); });
    } else backToIntro();
  };

  const section = SECTIONS[screen.name];
  const open = (next: Section) => setScreen(SECTION_SCREENS[next]);

  return (
    <AppFrame>
      {section && <TopNav active={section} accountName={account?.name ?? null} onOpen={open} />}
      {screen.name === 'intro' && (
        <Intro
          artists={artists}
          onPick={onPick}
          onDemo={onDemo}
          shareStats={shareStats}
          onShareStatsChange={setShareStats}
          signedIn={account !== null}
          onLogin={() => open('account')}
        />
      )}
      {screen.name === 'account' && (account ? (
        <Profile account={account} names={artists} onBack={() => open('recap')} onLogout={() => setAccount(null)} />
      ) : (
        <Login names={artists} onSelect={(picked) => { setAccount(picked); open('recap'); }} onBack={() => open('recap')} />
      ))}
      {screen.name === 'points' && <PointsSoon onBack={() => open('recap')} />}
      {screen.name === 'prep' && <Prep message={PREP_LINES[prepLine]} progress={null} onCancel={backToIntro} />}
      {screen.name === 'loading' && <Loading files={files} ready={ready} sets={sets} onRead={onRead} onDone={onLoaded} />}
      {screen.name === 'ambiguous' && <Ambiguous questions={screen.questions} points={points} shots={shots} onDone={onAnswered} />}
      {screen.name === 'building' && <Prep message="Building your recap…" progress={null} onCancel={backToIntro} />}
      {screen.name === 'opening' && <Prep message="Opening this recap…" progress={null} onCancel={backToIntro} />}
      {screen.name === 'story' && recap && (
        <StoryPlayer slides={SLIDES} recap={recap} shots={shots} initialSlide={screen.initialSlide} />
      )}
      {screen.name === 'check' && <ShotsCheck points={points} shots={shots} timing={getLastReport()} onRestart={backToIntro} />}
      {screen.name === 'error' && <FlowError kind={screen.kind} onAction={onErrorAction} />}
    </AppFrame>
  );
}
