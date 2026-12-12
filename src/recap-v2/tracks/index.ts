// The tracklist as data: what is here is what the story plays. A track whose data is missing is left out, and the rest
// are numbered in order, with their worlds.
import type { FC } from 'react';
import { formatClock, plural } from '../../lib/format';
import { stageLabel } from '../../story/recapViews';
import type { WidgetProps } from '../story';
import type { RecapData } from '../types';
import { CutWidget } from './Cut';
import { HomeBaseWidget, HoursWidget, MainCharacterWidget, ReconstructWidget, SongWidget } from './Numbers';
import { IdWidget, RememberWidget, SquadWidget, TwinWidget, VoteWidget } from './People';
import { PanoWidget } from './Pano';
import { RewindWidget } from './Rewind';
import { SwipeWidget } from './Swipe';

/** title: the part between *stars* is the green one. world: the shader's id (brief, section 5.2). */
export type Track = { id: string; label: string; title: string; body: string; world: number; Widget: FC<WidgetProps> };

export const HERO_WORLD = 0;
export const OUTRO_WORLD = 8;

/** Fewer clips than this are not worth a deck. */
const MIN_SWIPE = 4;
const MIN_CUT = 2;
const LOYAL = .5;

export function buildTracks(d: RecapData): Track[] {
  const tracks: (Track | false | undefined)[] = [
    d.clipsPlaced > 0 && d.swipeCandidates.length > 0 && {
      id: 'reconstruct', label: 'Getting your photos ready', world: 1, Widget: ReconstructWidget,
      title: 'Reconstructing *your festival.*',
      body: 'Every clip lands on the stage where it was filmed. Only time and place are read, never the picture.',
    },
    Math.round(d.hoursAtStages) >= 1 && {
      id: 'hours', label: 'Your hours', world: 2, Widget: HoursWidget,
      title: 'In front of *a stage.*',
      body: d.unplacedClip
        ? "One clip the GPS couldn't place, so we ask. Everything else matched itself."
        : 'Set by set, counted from your own clips.',
    },
    d.mainCharacter && mainCharacterTrack(d.mainCharacter),
    d.peak && {
      id: 'peak', label: `Your peak · Night ${d.peak.night}, ${formatClock(d.peak.t)}`, world: 10, Widget: SongWidget,
      ...(d.songGuess
        ? { title: 'The song you *were filming.*', body: 'We matched the time of your clips to the setlist. Is this the one?' }
        : { title: 'The minute you *went off.*', body: `${plural(d.peak.count, 'clip')} in five minutes. The rest of the night never came close.` }),
    },
    d.swipeCandidates.length >= MIN_SWIPE && {
      id: 'swipe', label: 'Swipe your summer', world: 3, Widget: SwipeWidget,
      title: 'Keep it *or skip it.*',
      body: 'Swipe right on the clips worth keeping, left on the rest. Your keepers build your Replay and your 15-second cut.',
    },
    homeBaseTrack(d),
    d.squad && {
      id: 'squad', label: 'Squad Sync', world: 11, Widget: SquadWidget,
      title: 'Where your squad *crossed paths.*',
      body: `${plural(d.squad.length, 'friend')} synced their recaps. You only see someone who also said yes.`,
    },
    d.mainStage360 && {
      id: 'pano', label: `Back at ${d.mainStage360.stage} · 360°`, world: 13, Widget: PanoWidget,
      title: `You're back at *${d.mainStage360.stage}.*`,
      body: `Night ${d.mainStage360.night}, ${formatClock(d.mainStage360.at)}, ${d.mainStage360.artist}. Redrawn in 360°. Drag or slide to look around.`,
    },
    d.nightRewind && {
      id: 'rewind', label: `Night rewind · Night ${d.nightRewind.night}`, world: 14, Widget: RewindWidget,
      title: `Night ${d.nightRewind.night}, *rewound.*`,
      body: 'Drag through the night. Your dot follows your clips, and you see who was on every stage at that minute.',
    },
    d.rememberThis && {
      id: 'remember', label: `Interlude · Night ${d.rememberThis.night}, ${formatClock(d.rememberThis.t)}`, world: 6, Widget: RememberWidget,
      title: 'Remember *this one?*',
      body: `${plural(d.rememberThis.items, 'clip')}. About ${d.rememberThis.minutes} minutes at ${d.rememberThis.stage}. Just you, at ${formatClock(d.rememberThis.t)}.`,
    },
    d.swipeCandidates.length >= MIN_CUT && {
      id: 'cut', label: 'Your summer in 15 seconds', world: 7, Widget: CutWidget,
      title: 'Your festival, *cut on the beat.*',
      body: 'Your keepers, edited to the beat, ready for your story. Tap a clip to drop it, shuffle the order, export.',
    },
    d.twin && {
      id: 'twin', label: 'Your festival twin', world: 12, Widget: TwinWidget,
      title: 'Someone did *your exact festival.*',
      body: `Same stages, same hours, ${d.twin.sharedSets} of your ${d.outroNumbers.sets} sets. Anonymous, until you both wave.`,
    },
    d.festivalId && {
      id: 'id', label: 'Your festival ID', world: 0, Widget: IdWidget,
      title: 'Meet your *alter ego.*',
      body: `Your nickname comes from your two strongest stats.${d.festivalId.rank ? ` The stamp is your rank across everyone at ${d.festival.name} ${d.festival.year}.` : ''}`,
    },
    {
      id: 'vote', label: "Next year's lineup", world: 2, Widget: VoteWidget,
      title: 'Who should play *next year?*',
      body: d.voteOptions.length ? 'Picked from your top artists. One vote, and it goes to the festival team.' : 'One name, one vote. It goes to the festival team.',
    },
  ];
  return tracks.filter((t): t is Track => !!t);
}

function mainCharacterTrack({ mostFilmed, favourite, favouriteFrom }: NonNullable<RecapData['mainCharacter']>): Track {
  const track = { id: 'main', label: 'Your main character', world: 9, Widget: MainCharacterWidget };
  if (!favourite) return { ...track, title: `Your camera had *one favourite: ${mostFilmed.name}.*`, body: 'The artist you filmed the most, by clips.' };
  if (favourite.name === mostFilmed.name) {
    return {
      ...track,
      title: `${favouriteFrom === 'app' ? 'Loyal.' : `${favourite.name}.`} *Your main character.*`,
      body: favouriteFrom === 'app' ? 'Your favourite was your main character.' : 'Booked for the most sets, filmed the most by you.',
    };
  }
  return favouriteFrom === 'app'
    ? { ...track, title: `You said ${favourite.name}. *Your camera said ${mostFilmed.name}.*`, body: "Your favourite in the app vs. the artist you actually filmed the most. Plot twist, we won't tell." }
    : { ...track, title: `The lineup said ${favourite.name}. *Your camera said ${mostFilmed.name}.*`, body: 'The artist booked for the most sets vs. the one you actually filmed the most.' };
}

function homeBaseTrack(d: RecapData): Track | undefined {
  const onPlan = d.zoneHours.filter((z) => d.plan.some((s) => s.name === z.stage));
  if (onPlan.length < 2) return undefined;
  const share = onPlan[0].hours / onPlan.reduce((sum, z) => sum + z.hours, 0);
  const home = stageLabel(onPlan[0].stage);
  return {
    id: 'home', label: 'Your home base', world: 4, Widget: HomeBaseWidget,
    title: share >= LOYAL ? `${home} stage *loyalist.*` : `${home} stage *was home.*`,
    body: `${Math.round(share * 100)}% of your stage time happened in one place. ${share >= LOYAL ? 'Respect.' : 'The rest, you shared.'}`,
  };
}
