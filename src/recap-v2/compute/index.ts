// computeRecap(): everything the scroll story shows, from the fan's own clips and the festival program. Pure.
import { formatClock } from '../../lib/format';
import { nightOf as nightOfTime, stageLabel, stagesByTime, topArtists } from '../../story/recapViews';
import { FOOTAGE, footageFor, type Footage } from '../data/footage';
import { planOf } from '../data/mapPlan';
import type { Recap, Slot } from '../../types';
import type { PlanStage, RecapData, RecapInput } from '../types';
import { setsAsPlaced, shortestVisit } from './fallbacks';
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
/** One set in common is a coincidence, not a twin. */
const MIN_TWIN_SETS = 2;

export function computeRecap(input: RecapInput): RecapData {
  const { recap, stages, lineup, aggregates = {} } = input;
  const plan = planOf(stages, recap.concerts.map((c) => c.slot.stage));
  const nearest = aggregates.twin;
  const isTwin = !!nearest && nearest.overlap >= MIN_TWIN_OVERLAP && nearest.sharedSets >= MIN_TWIN_SETS;
  const latestOut = formatClock(recap.latestPhoto.at);
  const common = {
    festival: recap.festival,
    plan,
    squad: aggregates.squad?.length ? aggregates.squad : undefined,
    twin: isTwin ? nearest : undefined,
    closestFan: isTwin ? undefined : nearest,
    fansCompared: aggregates.fansCompared,
    voteOptions: aggregates.voteOptions ?? [],
    topArtists: topArtists(recap, TOP_ARTISTS).map(({ artist, stage, night }) => ({ name: artist, stage, night })),
  };

  // The saved recap numbers its latest night, and that gives the day of night 1
  const firstDay = dayOf(ms(recap.latestPhoto.at)) - recap.latestPhoto.night + 1;
  const placed = placeAll(input.items, stages, lineup, input.choices ?? {}, firstDay, recap.festival.nights)
    .filter((p) => p.lat != null || !input.scannedNights || input.scannedNights.includes(p.night));
  const sets = setsAsPlaced(recap, firstDay);
  const nightOfSlot = (slot: Slot) => dayOf(ms(slot.startsAt)) - firstDay + 1;
  if (!placed.length) return { ...common, ...fromSavedRecap(input, latestOut, plan, sets, firstDay) };

  const music = new Set(stages.filter((s) => s.type === 'STAGE').map((s) => s.name));
  const measured = [...zoneMinutes(placed)].sort((a, b) => b[1] - a[1]);
  // No clip at a stage by these rules: the backend placed some, or there would be no recap
  const minutes = measured.some(([zone]) => music.has(zone)) ? measured : savedMinutes(recap);
  const zones = placed.flatMap((p) => (p.zone !== null && p.zone !== WALK ? [p.zone] : []));
  const found = findPeak(placed);
  const counts = clipsByArtist(placed);
  const raw = rawStats(placed, stages, lineup, nightOfSlot, input.fronts ?? {});

  return {
    ...common,
    clipsPlaced: zones.length,
    topStage: most(zones.filter((zone) => music.has(zone))),
    hoursAtStages: minutes.reduce((sum, [zone, m]) => sum + (music.size && !music.has(zone) ? 0 : m), 0) / 60,
    unplacedClip: unplacedClip(placed),
    mainCharacter: mainCharacter(counts, lineup, input.favourites?.[0]),
    peak: found?.peak,
    calmPeak: findPeak(placed, 1)?.peak,
    artistCounts: ranking(counts.size ? counts : photosByArtist(recap)),
    songGuess: found ? guessSong(found.set, found.median, input.setlists ?? {}) : undefined,
    swipeCandidates: swipeCandidates(placed),
    clipLabels: Object.fromEntries(placed.filter((p) => p.picked).map((p) => [p.id, clipLabel(p)])),
    zoneHours: minutes.map(([stage, m]) => ({ stage, hours: m / 60 })),
    mainStage360: mainStageMoment(placed, mainStageName(stages), input.footage)
      ?? mainStageMoment(sets, mainStageName(stages), input.footage),
    nightRewind: nightRewind(placed, lineup, stages, plan, firstDay)
      ?? nightRewind(sets, lineup, stages, plan, firstDay) ?? nightRewind(placed, lineup, stages, plan, firstDay, 1)
      ?? nightRewind(sets, lineup, stages, plan, firstDay, 1),
    rememberThis: rememberThis(placed, recap.festival.nights, input.favourites) ?? shortestVisit(recap, placed, firstDay),
    festivalId: festivalId(raw, aggregates.percentiles, spareStats(recap)),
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

const photosByArtist = (recap: Recap) => recap.concerts.reduce(
  (all, { slot, photos }) => all.set(slot.artist, (all.get(slot.artist) ?? 0) + photos), new Map<string, number>(),
);
const ranking = (counts: Map<string, number>) => [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
const savedMinutes = (recap: Recap) => stagesByTime(recap).map(({ stage, minutes }): [string, number] => [stage, minutes]);

/** Out of all the stage time, the part at the top stage; out of all the nights, the ones with a set. */
function spareStats(recap: Recap): { loyalty?: number; allDays: number } {
  const times = stagesByTime(recap);
  const total = times.reduce((sum, s) => sum + s.minutes, 0);
  const nights = new Set(recap.concerts.map((c) => nightOfTime(recap, c.firstPhotoAt)));
  return { ...(total > 0 && { loyalty: times[0].minutes / total }), allDays: nights.size / recap.festival.nights };
}

/**
 * A filmed set, if the fan was at one. Else the Main Stage set with the most clips, or the fan's own top set when they
 * never were there. The moment is the middle of its clips.
 */
function mainStageMoment(placed: Placed[], main: string | null, footage: Footage[] = FOOTAGE): RecapData['mainStage360'] {
  const all = placed.flatMap((p) => (p.set ? [p.set] : []));
  const filmed = placed.flatMap((p) => (p.set && footageFor({ ...p.set, night: p.night }, footage) ? [p.set] : []));
  const set = most(filmed) ?? most(all.filter((s) => s.stage === main)) ?? most(all);
  if (!set) return undefined;
  const clips = placed.filter((p) => p.set?.id === set.id);
  return { at: iso(median(clips.map((c) => c.at))), night: clips[0].night, artist: set.artist, stage: set.stage };
}

type FromSaved = Omit<RecapData, 'festival' | 'plan' | 'squad' | 'twin' | 'closestFan' | 'fansCompared' | 'voteOptions' | 'topArtists'>;

/** A recap opened from a link: no clips on this phone, so only what the backend kept. */
function fromSavedRecap({ recap, lineup, stages, favourites, aggregates, savedStats, footage }: RecapInput, latestOut: string,
  plan: PlanStage[], sets: Placed[], firstDay: number): FromSaved {
  const perArtist = photosByArtist(recap);
  const perStage = new Map<string, number>();
  for (const { slot, photos } of recap.concerts) perStage.set(slot.stage, (perStage.get(slot.stage) ?? 0) + photos);
  const night = (at: string) => nightOfTime(recap, at);
  const main = mainStageName(stages);
  const byPhotos = [...recap.concerts].sort((a, b) => b.photos - a.photos);
  const top = byPhotos.find((c) => footageFor({ ...c.slot, night: night(c.firstPhotoAt) }, footage))
    ?? byPhotos.find((c) => c.slot.stage === main) ?? byPhotos[0];
  const { peak } = recap;
  const calmPeak = { t: peak.at, night: night(peak.at), count: peak.photos, stage: peak.stage, artist: peak.artist };
  // The sets say which headliners they saw; the other stats need the clips
  const { headliners } = rawStats(sets, stages, lineup, (slot) => dayOf(ms(slot.startsAt)) - firstDay + 1, {});
  return {
    clipsPlaced: [...perArtist.values()].reduce((sum, n) => sum + n, 0),
    topStage: [...perStage].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
    hoursAtStages: recap.totalMinutes / 60,
    mainCharacter: mainCharacter(perArtist, lineup, favourites?.[0]),
    peak: peak.photos >= MIN_PEAK ? calmPeak : undefined,
    calmPeak,
    artistCounts: ranking(perArtist),
    rawStats: savedStats,
    nightRewind: nightRewind(sets, lineup, stages, plan, firstDay, 1),
    rememberThis: shortestVisit(recap, [], firstDay),
    festivalId: festivalId(savedStats ?? { ...(headliners !== undefined && { headliners }) }, aggregates?.percentiles, spareStats(recap)),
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
