// computeRecap(): everything the scroll story shows, from the fan's own clips and the festival program. Pure.
import { formatClock } from '../../lib/format';
import { nightOf as nightOfTime, stageLabel, stagesByTime, topArtists } from '../../story/recapViews';
import { planOf } from '../data/mapPlan';
import type { RecapData, RecapInput } from '../types';
import { festivalId, mainStageName, rawStats } from './festivalId';
import { zoneMinutes } from './hours';
import { mainCharacter } from './mainCharacter';
import { nightRewind } from './nightRewind';
import { findPeak, guessSong, MIN_PEAK } from './peak';
import { placeAll, unplacedClip, WALK, type Placed } from './placement';
import { rememberThis } from './remember';
import { swipeCandidates } from './swipe';
import { dayOf, iso, median, most, ms } from './time';

const TOP_ARTISTS = 5;
const MIN_TWIN_OVERLAP = .7;

export function computeRecap(input: RecapInput): RecapData {
  const { recap, stages, lineup, aggregates = {} } = input;
  const plan = planOf(stages);
  const latestOut = formatClock(recap.latestPhoto.at);
  const common = {
    festival: recap.festival,
    plan,
    squad: aggregates.squad?.length ? aggregates.squad : undefined,
    twin: aggregates.twin && aggregates.twin.overlap >= MIN_TWIN_OVERLAP ? aggregates.twin : undefined,
    voteOptions: aggregates.voteOptions ?? [],
    topArtists: topArtists(recap, TOP_ARTISTS).map(({ artist, stage, night }) => ({ name: artist, stage, night })),
  };

  // The saved recap numbers its latest night, and that gives the day of night 1
  const firstDay = dayOf(ms(recap.latestPhoto.at)) - recap.latestPhoto.night + 1;
  const placed = placeAll(input.items, stages, lineup, input.choices ?? {}, firstDay, recap.festival.nights)
    .filter((p) => p.lat != null || !input.scannedNights || input.scannedNights.includes(p.night));
  if (!placed.length) return { ...common, ...fromSavedRecap(input, latestOut) };

  const music = new Set(stages.filter((s) => s.type === 'STAGE').map((s) => s.name));
  const minutes = [...zoneMinutes(placed)].sort((a, b) => b[1] - a[1]);
  const zones = placed.flatMap((p) => (p.zone !== null && p.zone !== WALK ? [p.zone] : []));
  const found = findPeak(placed);
  const raw = rawStats(placed, stages, lineup, (slot) => dayOf(ms(slot.startsAt)) - firstDay + 1, input.fronts ?? {});

  return {
    ...common,
    clipsPlaced: zones.length,
    topStage: most(zones.filter((zone) => music.has(zone))),
    hoursAtStages: minutes.reduce((sum, [zone, m]) => sum + (music.has(zone) ? m : 0), 0) / 60,
    unplacedClip: unplacedClip(placed),
    mainCharacter: mainCharacter(clipsByArtist(placed), lineup, input.favourites?.[0]),
    peak: found?.peak,
    songGuess: found ? guessSong(found.set, found.median, input.setlists ?? {}) : undefined,
    swipeCandidates: swipeCandidates(placed),
    clipLabels: Object.fromEntries(placed.filter((p) => p.picked).map((p) => [p.id, clipLabel(p)])),
    zoneHours: minutes.map(([stage, m]) => ({ stage, hours: m / 60 })),
    mainStage360: mainStageMoment(placed, mainStageName(stages)),
    nightRewind: nightRewind(placed, lineup, stages, plan, firstDay),
    rememberThis: rememberThis(placed, recap.festival.nights, input.favourites),
    festivalId: festivalId(raw, aggregates.percentiles),
    rawStats: raw,
    outroNumbers: {
      days: new Set(placed.map((p) => p.night)).size,
      sets: new Set(placed.flatMap((p) => (p.set ? [p.set.id] : []))).size,
      clips: placed.length,
      latestOut,
      outRaved: aggregates.outRaved,
    },
  };
}

function clipLabel({ t, zone, set }: Placed): string {
  if (set) return `${stageLabel(set.stage)} · ${set.artist}`;
  return zone !== null && zone !== WALK ? `${formatClock(t)} · ${stageLabel(zone)}` : formatClock(t);
}

function clipsByArtist(placed: Placed[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const { set } of placed) if (set) counts.set(set.artist, (counts.get(set.artist) ?? 0) + 1);
  return counts;
}

/** The Main Stage set with the most clips, at the middle of them. */
function mainStageMoment(placed: Placed[], main: string | null): RecapData['mainStage360'] {
  const set = most(placed.flatMap((p) => (p.set && p.set.stage === main ? [p.set] : [])));
  if (!set) return undefined;
  const clips = placed.filter((p) => p.set?.id === set.id);
  return { at: iso(median(clips.map((c) => c.at))), night: clips[0].night, artist: set.artist, stage: set.stage };
}

type FromSaved = Omit<RecapData, 'festival' | 'plan' | 'squad' | 'twin' | 'voteOptions' | 'topArtists'>;

/** A recap opened from a link: no clips on this phone, so only what the backend kept. */
function fromSavedRecap({ recap, lineup, stages, favourites, aggregates }: RecapInput, latestOut: string): FromSaved {
  const perArtist = new Map<string, number>();
  const perStage = new Map<string, number>();
  for (const { slot, photos } of recap.concerts) {
    perArtist.set(slot.artist, (perArtist.get(slot.artist) ?? 0) + photos);
    perStage.set(slot.stage, (perStage.get(slot.stage) ?? 0) + photos);
  }
  const night = (at: string) => nightOfTime(recap, at);
  const main = mainStageName(stages);
  const [top] = recap.concerts.filter((c) => c.slot.stage === main).sort((a, b) => b.photos - a.photos);
  const { peak } = recap;
  return {
    clipsPlaced: [...perArtist.values()].reduce((sum, n) => sum + n, 0),
    topStage: [...perStage].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
    hoursAtStages: recap.totalMinutes / 60,
    mainCharacter: mainCharacter(perArtist, lineup, favourites?.[0]),
    peak: peak.photos >= MIN_PEAK
      ? { t: peak.at, night: night(peak.at), count: peak.photos, stage: peak.stage, artist: peak.artist }
      : undefined,
    swipeCandidates: [],
    clipLabels: {},
    zoneHours: stagesByTime(recap).map(({ stage, minutes }) => ({ stage, hours: minutes / 60 })),
    mainStage360: top && { at: top.firstPhotoAt, night: night(top.firstPhotoAt), artist: top.slot.artist, stage: top.slot.stage },
    outroNumbers: {
      days: new Set(recap.concerts.map((c) => night(c.firstPhotoAt))).size,
      sets: recap.concerts.length,
      clips: recap.photoCount,
      latestOut,
      outRaved: aggregates?.outRaved,
    },
  };
}
