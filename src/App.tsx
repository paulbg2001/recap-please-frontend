// Routing and the flow state machine (C, task C3). Owned by C: others don't edit this file.
//
//   intro ─tap─▶ prep ─files─▶ loading ─▶ [ambiguous ─▶ building] ─▶ story
//     ▲            │cancel        │error                    │error
//     └────────────┴──────────────┴──────▶ error ◀──────────┘
//   intro ─demo─▶ loading (no photos) ─▶ story on mockRecap
//   /recap/{id} or /r/{id} (share link; preview bots get the backend page) ─▶ getRecap ─▶ story, on the last slide
//   login (demo accounts, N6) ─▶ [welcome, the first time: favourite artist, Instagram, TikTok] ─▶ home; or guest ─▶ home ─▶ intro (the recap) or points (PointsSoon, the start page of tokens and raffle); the top menu links these three
//   My Profile opens from the home, the top menu and the story, and goes back to that same screen
//   The story is the scroll one (src/recap-v2), outside the phone frame; with the flag recap.v2 off, the tap-through one
//   ?check: after loading, the C1 check screen (what was read + timings) instead of the story
//   /tokens (M5): BP tokens, the map and "snap to earn"; /tokens/raffle (M8). Both open from points
//   /admin, /admin/map, /admin/program… (M2): the organizer dashboard; an organizer who logs in on the first page lands there too
import { useEffect, useRef, useState } from 'react';
import { ApiError, createRecap, getLineup, getMyProfile, getPersonaStats, getRecap, getStages, isMyRecap, match, sendEvent, updateRecap } from './api';
import { Login } from './account/Login';
import { Welcome } from './account/Welcome';
import { AdminApp } from './admin/AdminApp';
import { isAdminPath } from './admin/routes';
import { Home } from './home/Home';
import { mockRecap, mockShots } from './mockRecap';
import { TopNav, type Section } from './nav/TopNav';
import { PointsSoon } from './points/PointsSoon';
import { cardIn, hasRecap, loadHistory, recordCard, recordRecap, syncHistory } from './profile/history';
import { Profile } from './profile/Profile';
import { profileId } from './profile/profileId';
import { rarestCard } from './profile/rarity';
import { useAvatar } from './profile/useAvatar';
import { useTwinInbox } from './profile/useTwinInbox';
import { recapV2 } from './recap-v2/flags';
import { RecapScreen } from './recap-v2/RecapScreen';
import type { StoryPlace } from './recap-v2/RecapStory';
import { Prep } from './story/screens/Prep';
import { Intro } from './story/screens/Intro';
import { RaffleScreen } from './tokens/RaffleScreen';
import { TokensHub } from './tokens/TokensHub';
import { clearSession, getSession } from './session';
import { SLIDES, withRarest } from './story/slides';
import { StoryPlayer, type SlideDef } from './story/StoryPlayer';
import type { DemoAccount, FanProfile, PersonaStats, PhotoMatch, PhotoPoint, Recap, Session, Shot } from './types';
import { AppFrame } from './ui/AppFrame';
import { toast } from './ui/toastStore';
import { Ambiguous } from './upload/Ambiguous';
import { FlowError, type FlowErrorKind } from './upload/FlowError';
import { Loading } from './upload/Loading';
import { pickPhotos, PREP_LINE_MS, PREP_LINES, type Picking } from './upload/pickPhotos';
import { warmUpLarge } from './upload/readShot';
import { ShotsCheck } from './upload/ShotsCheck';
import { retimeShots, stagePhotos, testMode } from './upload/testMode';
import { getLastReport } from './upload/timing';

type Screen =
  | { name: 'intro' }
  | { name: 'login' }
  | { name: 'welcome' }
  | { name: 'home' }
  | { name: 'points' }
  | { name: 'prep' }
  | { name: 'loading' }
  | { name: 'ambiguous'; questions: PhotoMatch[] }
  | { name: 'building' }
  | { name: 'opening' }
  | { name: 'story'; initialSlide: number; slides: SlideDef[]; own: boolean; place?: StoryPlace }
  | { name: 'profile'; from: Screen }
  | { name: 'check' }
  | { name: 'error'; kind: FlowErrorKind };

/** More questions than this and the fan gives up: the remaining ambiguous photos are left out. */
const MAX_QUESTIONS = 5;
/** The scroll story shows up to this many clips large. */
const MAX_LARGE_V2 = 20;
/** How long an opened recap waits for the profile's extras (whose it is, card rarity) before it shows without them. */
const EXTRAS_MS = 1500;
const SECTION_SCREENS: Record<Exclude<Section, 'profile'>, Screen> = { home: { name: 'home' }, recap: { name: 'intro' }, points: { name: 'points' } };
/** The story's world behind each screen (recap-v2/engine/worlds.frag.ts). */
const WORLDS: Record<Screen['name'], number> = {
  login: 2, welcome: 2, home: 0, intro: 10, points: 12, profile: 14, prep: 3, loading: 1, ambiguous: 11, building: 3, opening: 3, story: 8, check: 8, error: 6,
};
const DEMO_ARTISTS = [...new Set(mockRecap.concerts.map((c) => c.slot.artist))];

/** /recap/{id}, or the share link /r/{id}: Caddy gives people the app there, and only preview bots the backend page (A6). */
function recapIdFromPath(): string | null {
  return /^\/(?:recap|r)\/([A-Za-z0-9_-]+)\/?$/.exec(location.pathname)?.[1] ?? null;
}

function within<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([promise, new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms))]);
}

/** The earliest clip that two different stages could claim: the one the scroll story asks about. */
function firstByTime(unclear: PhotoMatch[], read: PhotoPoint[]): string | null {
  const times = new Map(read.map((p) => [p.id, p.takenAt ?? '']));
  return unclear
    .filter((p) => new Set(p.candidates.map((c) => c.stage)).size > 1)
    .sort((a, b) => (times.get(a.photoId) ?? '').localeCompare(times.get(b.photoId) ?? ''))[0]?.photoId ?? null;
}

const CHECK_MODE = new URLSearchParams(location.search).has('check');
/** ?test: any photos make a recap, placed on real sets of the program (upload/testMode). */
const TEST_MODE = testMode();

/** /admin and its pages (M2) are the organizer dashboard, full width; everything else is the fan app. */
export function App() {
  if (/^\/tokens\/?$/.test(location.pathname)) return <AppFrame world={14}><TokensHub /></AppFrame>;
  if (/^\/tokens\/raffle\/?$/.test(location.pathname)) return <AppFrame world={9}><RaffleScreen /></AppFrame>;
  return isAdminPath(location.pathname) ? <AdminApp /> : <FanApp />;
}

function FanApp() {
  // Only the address the app was opened with: a recap made here also ends up in the URL, and must not be loaded again
  const [sharedId] = useState(recapIdFromPath);
  const [saved] = useState(() => getSession('FAN'));
  const [v2] = useState(() => recapV2());
  const [screen, setScreen] = useState<Screen>(() => ({ name: sharedId ? 'opening' : saved ? 'home' : 'login' }));
  const [artists, setArtists] = useState(DEMO_ARTISTS);
  const [shareStats, setShareStats] = useState(true);
  // Past the login page. Someone who opened a shared recap isn't, until they make their own
  const [entered, setEntered] = useState(saved !== null);
  // null = guest
  const [account, setAccount] = useState<DemoAccount | null>(saved?.account ?? null);
  const profile = profileId(account);
  const avatar = useAvatar(profile);
  // The favourite artist and handles: null until loaded, for guests only once they open My Profile
  const [fanProfile, setFanProfile] = useState<FanProfile | null>(null);
  const [prepLine, setPrepLine] = useState(0);
  const [files, setFiles] = useState<File[]>([]);
  const [points, setPoints] = useState<PhotoPoint[]>([]);
  const [shots, setShots] = useState<Shot[]>([]);
  // The story left through its Home button, until another recap starts
  const [leftStory, setLeftStory] = useState<{ screen: Screen; path: string } | null>(null);
  const [recap, setRecap] = useState<Recap | null>(null);
  const [sets, setSets] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const [choices, setChoices] = useState<Record<string, number>>({});
  // The clip the scroll story asks about itself
  const [storyQuestion, setStoryQuestion] = useState<string | null>(null);
  const picking = useRef<Picking | null>(null);
  const questions = useRef<PhotoMatch[]>([]);
  // A new pick or a restart makes answers from an older one land nowhere
  const run = useRef(0);
  // How common each persona is; null until it arrives, or when it can't
  const personaStats = useRef<PersonaStats | null>(null);
  const saving = useRef<Promise<void>>(Promise.resolve());
  // The recap on screen is the fan's: not the demo, not a friend's
  const ownRecap = useRef(false);

  const loadPersonaStats = () => getPersonaStats().then(
    (stats) => { personaStats.current = stats; },
    () => { /* the story goes without the rarest card */ },
  );
  const slidesFor = (owner: string) => (
    ownRecap.current ? withRarest(SLIDES, rarestCard(loadHistory(owner), personaStats.current)) : SLIDES
  );

  // A session from before (or a guest): the profile comes later, for the recap and My Profile
  useEffect(() => {
    if (!entered || fanProfile) return;
    let cancelled = false;
    getMyProfile().then((loaded) => { if (!cancelled) setFanProfile(loaded); }, () => { /* without a favourite */ });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entered, account]);

  // A twin who said hi shows on Home, every time Home opens
  const homeTwins = useTwinInbox(entered && screen.name === 'home');

  useEffect(() => {
    if (!entered) return;   // not before the login: it would start a guest session
    getLineup().then(
      (slots) => { if (slots.length) setArtists([...new Set(slots.map((s) => s.artist))]); },
      () => { /* the intro keeps the demo names */ },
    );
  }, [entered]);

  useEffect(() => {
    if (!sharedId) return;
    const owner = profileId(saved?.account ?? null);
    const current = run.current;
    const mine = hasRecap(owner, sharedId) ? Promise.resolve(true) : isMyRecap(sharedId).catch(() => false);
    const stats = loadPersonaStats();
    getRecap(sharedId).then(
      async (opened) => {
        // A friend opening a share link: Caddy sends people here directly, so the visit is counted here (A6)
        if (location.pathname.startsWith('/r/')) void sendEvent(opened.id, 'LINK_VISIT');
        const own = mine.then(async (yes) => {
          if (yes) {
            recordRecap(owner, opened);
            // Made on another phone: its card is on the account
            await Promise.all([stats, saved?.account && syncHistory(owner, () => run.current === current).catch(() => { /* the story makes one */ })]);
          }
          return yes;
        });
        const isOwn = await within(own, EXTRAS_MS, false);
        if (run.current !== current) return;   // cancelled meanwhile
        ownRecap.current = isOwn;
        const slides = slidesFor(owner);
        setRecap(opened);
        setShots([]);
        setScreen({ name: 'story', initialSlide: slides.length - 1, slides, own: isOwn });
      },
      (e: unknown) => {
        const status = e instanceof ApiError ? e.status : 0;
        setScreen({ name: 'error', kind: status === 401 ? 'SESSION' : status === 404 ? 'MISSING' : 'NETWORK' });
      },
    );
  }, [sharedId, saved]);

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
    setScreen(entered ? { name: 'intro' } : { name: 'login' });
  };

  const startLoading = (picked: File[]) => {
    run.current++;
    questions.current = [];
    setChoices({});
    setStoryQuestion(null);
    ownRecap.current = false;
    if (picked.length) void loadPersonaStats();
    setFiles(picked);
    setLeftStory(null);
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
      const saved = await createRecap({ photos, choices, shareStats });
      recordRecap(profile, saved);   // even if the fan didn't wait for it: the backend has it
      if (run.current !== current) return false;
      ownRecap.current = true;
      setRecap(saved);
      setSets(saved.concerts.length);
      history.replaceState(null, '', `/recap/${saved.id}`);
      return true;
    } catch (e) {
      if (run.current !== current) return false;
      if (e instanceof ApiError && e.code === 'NO_CONCERTS') fail('NO_CONCERTS');
      else if (e instanceof ApiError && e.code === 'NETWORK') fail('NETWORK');
      else if (e instanceof ApiError && e.status === 401) fail('SESSION');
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
      const unclear = result.photos.filter((p) => p.status === 'AMBIGUOUS' && p.candidates.length > 1);
      // One question goes into the scroll story, when the recap can be built without its answer
      const held = v2 && result.concerts.length ? firstByTime(unclear, read) : null;
      setStoryQuestion(held);
      const ambiguous = unclear.filter((p) => p.photoId !== held).slice(0, MAX_QUESTIONS);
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
      if (e instanceof ApiError && e.status === 401) return fail('SESSION');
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
    if (!TEST_MODE) {
      setPoints(read);
      setShots(readShots);
      void matchAndBuild(read);
      return;
    }
    const current = run.current;
    void Promise.all([getLineup(), getStages()])
      .then(([lineup, stages]) => stagePhotos(read, lineup, stages), () => read)
      .then((placed) => {
        if (run.current !== current) return;
        setPoints(placed);
        setShots(retimeShots(readShots, placed));
        void matchAndBuild(placed);
      });
  };

  const startStory = () => setScreen({ name: 'story', initialSlide: 0, slides: slidesFor(profile), own: ownRecap.current });

  const onLoaded = () => {
    void warmUpLarge(files, shots, (big) => setShots((all) => all.map((s) => (s.id === big.id ? big : s))), v2 ? MAX_LARGE_V2 : undefined);
    if (CHECK_MODE && files.length) setScreen({ name: 'check' });
    else if (questions.current.length) setScreen({ name: 'ambiguous', questions: questions.current });
    else startStory();
  };

  const onAnswered = async (answers: Record<string, number>) => {
    const current = ++run.current;
    setChoices(answers);
    setScreen({ name: 'building' });
    if (await buildRecap(points, answers, current)) startStory();
  };

  /** An answer from inside the scroll story. One save after another, so that the last answer is the one that stays. */
  const onStoryAnswer = (clipId: string, slotId: number) => {
    if (!recap) return;
    const current = run.current;
    const answers = { ...choices, [clipId]: slotId };
    setChoices(answers);
    saving.current = saving.current
      .then(() => updateRecap(recap.id, { photos: points, choices: answers, shareStats }))
      .then((saved) => {
        recordRecap(profile, saved);
        if (run.current === current) setRecap(saved);
      }, () => { /* the story on this phone has the answer anyway */ });
  };

  const onErrorAction = () => {
    if (screen.name === 'error' && screen.kind === 'SESSION') return leave();
    // A lost signal keeps the photos already read: try again with them
    if (screen.name === 'error' && screen.kind === 'NETWORK' && points.length) {
      const current = ++run.current;
      setScreen({ name: 'building' });
      void buildRecap(points, {}, current).then((ok) => { if (ok) startStory(); });
    } else backToIntro();
  };

  /** null: a guest, whose token comes with the first request. An account's first login asks Welcome's questions. */
  const enter = async (session: Session | null) => {
    if (session?.role === 'ORGANIZER') return location.assign('/admin');
    if (!session) clearSession('FAN');
    const known = session?.account ? await getMyProfile().catch(() => null) : null;
    setFanProfile(known);
    setAccount(session?.account ?? null);
    setEntered(true);
    setScreen(session?.account && known && !known.completed ? { name: 'welcome' } : { name: 'home' });
  };
  const leave = () => {
    run.current++;
    clearSession('FAN');
    // The next fan on this phone must not find this one's photos
    setFiles([]);
    setLeftStory(null);
    setPoints([]);
    setShots([]);
    setRecap(null);
    setAccount(null);
    setFanProfile(null);
    setEntered(false);
    if (location.pathname !== '/') history.replaceState(null, '', '/');
    setScreen({ name: 'login' });
  };
  /** Home from a story keeps it in memory, photos too, so that the fan can go back to where they were. */
  const leaveStory = (from: Screen) => {
    setLeftStory({ screen: from, path: location.pathname });
    if (location.pathname !== '/') history.replaceState(null, '', '/');
    setScreen(entered ? { name: 'home' } : { name: 'login' });
  };
  const resumeStory = () => {
    if (!leftStory) return;
    history.replaceState(null, '', leftStory.path);
    setScreen(leftStory.screen);
  };
  const openProfile = (from: Screen) => setScreen({ name: 'profile', from });
  const open = (next: Section) => (next === 'profile' ? openProfile(screen) : setScreen(SECTION_SCREENS[next]));

  if (screen.name === 'story' && recap && v2) {
    return (
      <RecapScreen
        recap={recap}
        demo={recap === mockRecap}
        own={screen.own}
        points={points}
        shots={shots}
        files={files}
        choices={choices}
        question={storyQuestion}
        scannedNights={account?.nights ?? null}
        favourite={fanProfile?.favouriteArtist ?? null}
        shareStats={shareStats}
        onAnswer={onStoryAnswer}
        savedCard={screen.own ? cardIn(profile, recap.id) : null}
        onCard={(card) => recordCard(profile, recap.id, card)}
        place={screen.place}
        avatarUrl={avatar.url}
        onProfile={(place) => openProfile({ ...screen, place })}
        onHome={(place) => leaveStory({ ...screen, place })}
        onAgain={backToIntro}
      />
    );
  }

  return (
    <AppFrame world={WORLDS[screen.name]}>
      {TEST_MODE && (
        <div className="pointer-events-none fixed left-1/2 top-2 z-50 -translate-x-1/2 rounded-full bg-[#ffd36e] px-3 py-1 text-[11px] font-extrabold tracking-widest text-black">
          TEST MODE
        </div>
      )}
      {(screen.name === 'intro' || screen.name === 'points') && (
        <TopNav
          active={screen.name === 'intro' ? 'recap' : 'points'}
          accountName={account?.name ?? null}
          avatarUrl={avatar.url}
          onOpen={open}
        />
      )}
      {screen.name === 'login' && <Login names={artists} onLogin={(session) => void enter(session)} onGuest={() => void enter(null)} />}
      {screen.name === 'welcome' && account && (
        <Welcome account={account} artists={artists} onDone={(saved) => { if (saved) setFanProfile(saved); setScreen({ name: 'home' }); }} />
      )}
      {screen.name === 'home' && (
        <Home
          account={account}
          names={artists}
          onRecap={() => open('recap')}
          onPoints={() => open('points')}
          onProfile={() => open('profile')}
          onLeave={leave}
          onResume={leftStory ? resumeStory : undefined}
          twinRequests={homeTwins.inbox?.requests.length ?? 0}
        />
      )}
      {screen.name === 'intro' && (
        <Intro
          artists={artists}
          onPick={onPick}
          onDemo={onDemo}
          shareStats={shareStats}
          onShareStatsChange={setShareStats}
        />
      )}
      {screen.name === 'points' && <PointsSoon onBack={() => open('home')} />}
      {screen.name === 'prep' && <Prep message={PREP_LINES[prepLine]} progress={null} onCancel={backToIntro} />}
      {screen.name === 'loading' && <Loading files={files} ready={ready} sets={sets} onRead={onRead} onDone={onLoaded} />}
      {screen.name === 'ambiguous' && <Ambiguous questions={screen.questions} points={points} shots={shots} onDone={onAnswered} />}
      {screen.name === 'building' && <Prep message="Building your recap…" progress={null} onCancel={backToIntro} />}
      {screen.name === 'opening' && <Prep message="Opening this recap…" progress={null} onCancel={backToIntro} />}
      {screen.name === 'story' && recap && (
        <StoryPlayer
          slides={screen.slides}
          recap={recap}
          shots={shots}
          initialSlide={screen.initialSlide}
          onProfile={(index) => openProfile({ ...screen, initialSlide: index })}
          onHome={(index) => leaveStory({ ...screen, initialSlide: index })}
        />
      )}
      {screen.name === 'profile' && (
        <Profile
          key={profile}
          profile={profile}
          account={account}
          v2={v2}
          avatar={avatar}
          onBack={() => setScreen(screen.from)}
          onMakeRecap={backToIntro}
          onLogin={leave}
          fanProfile={fanProfile}
          onFanProfile={setFanProfile}
          artists={artists}
        />
      )}
      {screen.name === 'check' && <ShotsCheck points={points} shots={shots} timing={getLastReport()} onRestart={backToIntro} />}
      {screen.name === 'error' && <FlowError kind={screen.kind} onAction={onErrorAction} />}
    </AppFrame>
  );
}
