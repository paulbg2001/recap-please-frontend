// What App shows for the scroll story: gets the festival program, computes the recap and keeps the fan's answers.
import { useEffect, useMemo, useState } from 'react';
import { getFestivalMap, getLineup, getMyVote, getSetlists, getStages, getTwin, getVoteOptions, rankStats, sendEvent, sendVote, waveAtTwin } from '../api';
import { Prep } from '../story/screens/Prep';
import type { FestivalCard, FestivalMap, PhotoPoint, Recap, Shot, Slot, Stage, TwinSearch } from '../types';
import { AppFrame } from '../ui/AppFrame';
import { topArtists } from '../story/recapViews';
import { computeRecap } from './compute';
import { DEMO_INPUT, DEMO_SHOTS } from './data/demo';
import { toItems, toThumbs, turnUpright } from './prepare';
import { RecapStory, type StoryPlace } from './RecapStory';
import { savedStats, saveStats } from './saved';
import { useSquad } from './squad';
import type { Aggregates, RecapInput, StatKey, VoteOption } from './types';

type Props = {
  recap: Recap;
  demo: boolean;
  /** The fan's own recap; otherwise it is someone else's, opened from a link. */
  own: boolean;
  points: PhotoPoint[];
  shots: Shot[];
  files: File[];
  /** Clip id → slot id, answered before the story. */
  choices: Record<string, number>;
  /** The clip left for the story to ask about. */
  question: string | null;
  scannedNights: number[] | null;
  /** From the fan's profile: track 03 compares it with who they filmed the most. */
  favourite?: string | null;
  shareStats: boolean;
  /** An answer from inside the story, to save with the recap. */
  onAnswer: (clipId: string, slotId: number) => void;
  /** The card their profile has for this recap, from this phone or another. */
  savedCard: FestivalCard | null;
  onCard: (card: FestivalCard) => void;
  place?: StoryPlace;
  avatarUrl: string | null;
  onProfile: (place: StoryPlace) => void;
  onHome: (place: StoryPlace) => void;
  onAgain: () => void;
};

type Program = { stages: Stage[]; lineup: Slot[]; vote: string | null; setlists: RecapInput['setlists']; voteOptions: VoteOption[] };
const VOTE_ARTISTS = 5;

/** How long the story waits for the twin. */
const TWIN_MS = 2500;

/** Null when it can't be known, or not in time: the track then says how twins are found. */
function loadTwin(recapId: string): Promise<TwinSearch | null> {
  return Promise.race([
    getTwin(recapId).catch(() => null),
    new Promise<null>((resolve) => { setTimeout(() => resolve(null), TWIN_MS); }),
  ]);
}

/** Without the program, the story still tells what the saved recap holds. */
async function loadProgram(recap: Recap): Promise<Program | null> {
  const vote = getMyVote().catch(() => null);
  // The extras: the story plays without them
  const setlists = getSetlists().then((all) => Object.fromEntries(all.map((s) => [s.slotId, s.songs])), () => undefined);
  const voteOptions = getVoteOptions(topArtists(recap, VOTE_ARTISTS).map((a) => a.artist)).then(
    (all) => all.map(({ name, percent }) => ({ name, ...(percent !== null && { percent }) })), () => [],
  );
  try {
    const [stages, lineup] = await Promise.all([getStages(), getLineup()]);
    return { stages, lineup, vote: await vote, setlists: await setlists, voteOptions: await voteOptions };
  } catch {
    return null;
  }
}

export function RecapScreen({ recap, demo, own, points, shots: readShots, files: picked, choices, question, scannedNights, favourite, shareStats, onAnswer, savedCard, onCard, place, avatarUrl, onProfile, onHome, onAgain }: Props) {
  const [program, setProgram] = useState<Program | null | 'loading'>(demo ? null : 'loading');
  const [twin, setTwin] = useState<TwinSearch | null>(null);
  const { squad, add: addFriend } = useSquad(recap);
  const [answers, setAnswers] = useState<Record<string, number>>(place?.answers ?? {});
  const [upright, setUpright] = useState<ReadonlyMap<string, string>>(new Map());
  const [percentiles, setPercentiles] = useState<Aggregates['percentiles']>(() => (
    // With a rank, the values on the card are the percentiles: the same card at once, offline too
    own && savedCard?.rank ? Object.fromEntries(savedCard.stats.map((s) => [s.key, s.value])) : undefined
  ));
  const [festivalMap, setFestivalMap] = useState<FestivalMap | null>(null);
  const shots = demo ? DEMO_SHOTS : readShots;

  // Comes while the story plays; without it, the home base is drawn on the stylised plan
  useEffect(() => {
    let cancelled = false;
    getFestivalMap().then((map) => { if (!cancelled) setFestivalMap(map); }, () => { /* the stylised plan */ });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (demo) return;
    let cancelled = false;
    void Promise.all([loadProgram(recap), own ? loadTwin(recap.id) : null]).then(([loaded, found]) => {
      if (cancelled) return;
      setTwin(found);
      setProgram(loaded);
    });
    return () => { cancelled = true; };
    // An answer computes the recap again, with the same program
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo, own, recap.id]);

  useEffect(() => {
    let cancelled = false;
    // Ids and rotations don't change while the larger copies come in
    void Promise.all(shots.filter((s) => s.rotate !== 0).map(async (s) => [s.id, await turnUpright(s)] as const)).then((turned) => {
      if (!cancelled && turned.length) setUpright(new Map(turned.flatMap(([id, url]) => (url ? [[id, url] as const] : []))));
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shots.length]);

  const data = useMemo(() => {
    if (program === 'loading') return null;
    if (demo) return computeRecap({ ...DEMO_INPUT, choices: answers });
    const computed = computeRecap({
      recap,
      items: program ? toItems(points, readShots) : [],
      stages: program?.stages ?? [],
      lineup: program?.lineup ?? recap.concerts.map((c) => c.slot),
      choices: { ...choices, ...answers },
      scannedNights,
      favourites: own && favourite ? [favourite] : undefined,
      aggregates: { percentiles, twin: twin?.nearest ?? undefined, fansCompared: twin?.compared ?? undefined, voteOptions: program?.voteOptions },
      setlists: program?.setlists,
      fronts: Object.fromEntries((program?.stages ?? []).flatMap((s) => (s.front?.length ? [[s.name, s.front]] : []))),
      savedStats: own ? savedStats(recap.id) ?? savedCard?.raw ?? undefined : undefined,
    });
    // Clips the fan has already skipped are not asked about again
    return computed.unplacedClip?.id === question ? computed : { ...computed, unplacedClip: undefined };
    // The larger copies change readShots, never what is computed from it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [program, demo, recap, points, choices, answers, question, scannedNights, favourite, percentiles, twin, own]);

  // Measured from the clips: kept on this phone, so that the festival ID is the same when the recap opens without them
  const measured = own && !demo && points.length && data?.rawStats ? JSON.stringify(data.rawStats) : null;
  useEffect(() => { if (measured) saveStats(recap.id, measured); }, [measured, recap.id]);

  // The rank comes while the story plays: without it, the ID shows the plain numbers
  const ranked = own && !demo && shareStats && data?.festivalId ? JSON.stringify(data.rawStats) : null;
  useEffect(() => {
    if (!ranked) return;
    let cancelled = false;
    rankStats<StatKey>(recap.id, JSON.parse(ranked) as Partial<Record<StatKey, number>>).then((answer) => {
      if (cancelled) return;
      const known = Object.entries(answer).filter((entry): entry is [StatKey, number] => typeof entry[1] === 'number');
      setPercentiles(Object.fromEntries(known));
    }, () => { /* no rank this time */ });
    return () => { cancelled = true; };
  }, [ranked, recap.id]);

  const thumbs = useMemo(() => (data ? toThumbs(shots, upright, data.clipLabels) : []), [shots, upright, data]);
  const files = useMemo(() => new Map(picked.map((file, i) => [`p${i}`, file])), [picked]);

  if (!data || program === 'loading') {
    return <AppFrame world={3}><Prep message="Setting the stage…" progress={null} onCancel={onAgain} /></AppFrame>;
  }
  const lineup = demo ? DEMO_INPUT.lineup : program?.lineup ?? recap.concerts.map((c) => c.slot);
  return (
    <RecapStory
      recapId={recap.id}
      data={data}
      festivalMap={festivalMap}
      thumbs={thumbs}
      files={demo ? new Map() : files}
      artists={[...new Set(lineup.map((s) => s.artist))]}
      demo={demo}
      shared={!demo && !own}
      place={place}
      avatarUrl={avatarUrl}
      onAnswer={(clipId, slotId) => {
        setAnswers((all) => ({ ...all, [clipId]: slotId }));
        if (own && !demo) onAnswer(clipId, slotId);
      }}
      onCard={own && !demo ? onCard : undefined}
      nicknameFrom={own && !demo ? savedCard?.nickname : undefined}
      onVote={(artist) => (demo ? Promise.resolve() : sendVote(artist))}
      savedVote={program?.vote ?? null}
      onShared={() => { if (own && !demo) void sendEvent(recap.id, 'SHARE'); }}
      onProfile={(left) => onProfile({ ...left, answers })}
      onHome={(left) => onHome({ ...left, answers })}
      onAgain={own && !demo ? undefined : onAgain}
      onPickClips={onAgain}
      squad={demo ? [] : squad}
      waves={twin?.waves ?? 0}
      onWave={twin?.nearest && !demo ? async () => {
        await waveAtTwin(recap.id, twin.nearest!.anonId);
        // Waving back is a yes: the contact comes with the twin
        const again = await getTwin(recap.id).catch(() => null);
        if (again) setTwin(again);
      } : undefined}
      onAddFriend={own && !demo ? addFriend : undefined}
    />
  );
}
