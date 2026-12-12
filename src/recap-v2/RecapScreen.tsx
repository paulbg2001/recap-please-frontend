// What App shows for the scroll story: gets the festival program, computes the recap and keeps the fan's answers.
import { useEffect, useMemo, useState } from 'react';
import { getFestivalMap, getLineup, getMyVote, getStages, rankStats, sendEvent, sendVote } from '../api';
import { Prep } from '../story/screens/Prep';
import type { FestivalMap, PhotoPoint, Recap, Shot, Slot, Stage } from '../types';
import { AppFrame } from '../ui/AppFrame';
import { computeRecap } from './compute';
import { DEMO_INPUT, DEMO_SHOTS } from './data/demo';
import { toItems, toThumbs, turnUpright } from './prepare';
import { RecapStory, type StoryPlace } from './RecapStory';
import type { Aggregates, StatKey } from './types';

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
  shareStats: boolean;
  /** An answer from inside the story, to save with the recap. */
  onAnswer: (clipId: string, slotId: number) => void;
  place?: StoryPlace;
  avatarUrl: string | null;
  onProfile: (place: StoryPlace) => void;
  onAgain: () => void;
};

type Program = { stages: Stage[]; lineup: Slot[]; vote: string | null };

/** Without the program, the story still tells what the saved recap holds. */
async function loadProgram(): Promise<Program | null> {
  const vote = getMyVote().catch(() => null);
  try {
    const [stages, lineup] = await Promise.all([getStages(), getLineup()]);
    return { stages, lineup, vote: await vote };
  } catch {
    return null;
  }
}

export function RecapScreen({ recap, demo, own, points, shots: readShots, files: picked, choices, question, scannedNights, shareStats, onAnswer, place, avatarUrl, onProfile, onAgain }: Props) {
  const [program, setProgram] = useState<Program | null | 'loading'>(demo ? null : 'loading');
  const [answers, setAnswers] = useState<Record<string, number>>(place?.answers ?? {});
  const [upright, setUpright] = useState<ReadonlyMap<string, string>>(new Map());
  const [percentiles, setPercentiles] = useState<Aggregates['percentiles']>(undefined);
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
    void loadProgram().then((loaded) => { if (!cancelled) setProgram(loaded); });
    return () => { cancelled = true; };
  }, [demo]);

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
      aggregates: { percentiles },
    });
    // Clips the fan has already skipped are not asked about again
    return computed.unplacedClip?.id === question ? computed : { ...computed, unplacedClip: undefined };
    // The larger copies change readShots, never what is computed from it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [program, demo, recap, points, choices, answers, question, scannedNights, percentiles]);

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
    return <AppFrame><Prep message="Setting the stage…" progress={null} onCancel={onAgain} /></AppFrame>;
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
      onVote={(artist) => (demo ? Promise.resolve() : sendVote(artist))}
      savedVote={program?.vote ?? null}
      onShared={() => { if (own && !demo) void sendEvent(recap.id, 'SHARE'); }}
      onProfile={(left) => onProfile({ ...left, answers })}
      onAgain={own && !demo ? undefined : onAgain}
    />
  );
}
