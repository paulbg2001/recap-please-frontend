// The tracklist as data: always the same 14 tracks, in order, with their worlds. A track whose data is missing says what
// is true instead (or what would fill it), never a made-up number.
import type { FC } from 'react';
import { formatClock, plural } from '../../lib/format';
import { stageLabel } from '../../story/recapViews';
import type { WidgetProps } from '../story';
import type { RecapData } from '../types';
import { CutWidget } from './Cut';
import { HomeBaseWidget, HoursWidget, MainCharacterWidget, ReconstructWidget, SongWidget } from './Numbers';
import { IdWidget, RememberWidget, SquadWidget, TwinWidget, VoteWidget } from './People';
import { footageFor } from '../data/footage';
import { PanoWidget } from './Pano';
import { RewindWidget } from './Rewind';
import { SwipeWidget } from './Swipe';

/** title: the part between *stars* is the green one. world: the shader's id (brief, section 5.2). */
export type Track = { id: string; label: string; title: string; body: string; world: number; Widget: FC<WidgetProps> };

export const HERO_WORLD = 0;
export const OUTRO_WORLD = 8;

const NO_CLIPS = 'Clips never leave the phone they were picked on, so this one needs them in hand.';
const LOYAL = .5;

export function buildTracks(d: RecapData): Track[] {
  const peak = d.peak ?? d.calmPeak;
  return [
    {
      id: 'reconstruct', label: 'Getting your photos ready', world: 1, Widget: ReconstructWidget,
      title: 'Reconstructing *your festival.*',
      body: 'Every clip lands on the stage where it was filmed. Only time and place are read, never the picture.',
    },
    {
      id: 'hours', label: 'Your hours', world: 2, Widget: HoursWidget,
      title: 'In front of *a stage.*',
      body: d.unplacedClip
        ? "One clip the GPS couldn't place, so we ask. Everything else matched itself."
        : 'Set by set, counted from your own clips.',
    },
    mainCharacterTrack(d),
    {
      id: 'peak', label: peak ? `Your peak · Night ${peak.night}, ${formatClock(peak.t)}` : 'Your peak', world: 10, Widget: SongWidget,
      ...(d.songGuess
        ? { title: 'The song you *were filming.*', body: 'We matched the time of your clips to the setlist. Is this the one?' }
        : d.peak
          ? { title: 'The minute you *went off.*', body: `${plural(d.peak.count, 'clip')} in five minutes. The rest of the night never came close.` }
          : { title: 'No rush. *You watched.*', body: `Never more than ${plural(peak?.count ?? 1, 'clip')} in five minutes. Phone down, eyes up.` }),
    },
    {
      id: 'swipe', label: 'Swipe your summer', world: 3, Widget: SwipeWidget,
      title: 'Keep it *or skip it.*',
      body: d.swipeCandidates.length
        ? 'Swipe right on the clips worth keeping, left on the rest. Your keepers build your Replay and your 15-second cut.'
        : NO_CLIPS,
    },
    homeBaseTrack(d),
    {
      id: 'squad', label: 'Squad Sync', world: 11, Widget: SquadWidget,
      title: 'Where your squad *crossed paths.*',
      body: d.squad
        ? `${plural(d.squad.length, 'friend')} synced their recaps. You only see someone who also said yes.`
        : 'Trade recap links with your friends and see how many sets you caught together.',
    },
    panoTrack(d),
    {
      id: 'rewind', label: d.nightRewind ? `Night rewind · Night ${d.nightRewind.night}` : 'Night rewind', world: 14, Widget: RewindWidget,
      title: d.nightRewind ? `Night ${d.nightRewind.night}, *rewound.*` : 'You were a *daytime person.*',
      body: d.nightRewind
        ? 'Drag through the night. Your dot follows your clips, and you see who was on every stage at that minute.'
        : 'No clips at a stage between 18:00 and 06:00.',
    },
    {
      id: 'remember', label: d.rememberThis ? `Interlude · Night ${d.rememberThis.night}, ${formatClock(d.rememberThis.t)}` : 'Interlude', world: 6, Widget: RememberWidget,
      title: 'Remember *this one?*',
      body: d.rememberThis
        ? `${plural(d.rememberThis.items, 'clip')}. About ${plural(d.rememberThis.minutes, 'minute')} at ${d.rememberThis.stage}. Just you, at ${formatClock(d.rememberThis.t)}.`
        : 'Every set you caught is in your Replay.',
    },
    {
      id: 'cut', label: 'Your summer in 15 seconds', world: 7, Widget: CutWidget,
      title: 'Your festival, *cut on the beat.*',
      body: d.swipeCandidates.length
        ? 'Your keepers, edited to the beat, ready for your story. Tap a clip to drop it, shuffle the order, export.'
        : NO_CLIPS,
    },
    twinTrack(d),
    {
      id: 'id', label: 'Your festival ID', world: 0, Widget: IdWidget,
      title: 'Meet your *alter ego.*',
      body: `Your nickname comes from your two strongest stats.${d.festivalId?.rank ? ` The stamp is your rank across everyone at ${d.festival.name} ${d.festival.year}.` : ''}`,
    },
    {
      id: 'vote', label: "Next year's lineup", world: 2, Widget: VoteWidget,
      title: 'Who should play *next year?*',
      body: d.voteOptions.length ? 'Picked from your top artists. One vote, and it goes to the festival team.' : 'One name, one vote. It goes to the festival team.',
    },
  ];
}

function panoTrack({ mainStage360: moment }: RecapData): Track {
  const track = { id: 'pano', world: 13, Widget: PanoWidget };
  if (!moment) return { ...track, label: 'Back at the stage · 360°', title: "You're back at *the stage.*", body: 'Redrawn in 360°. Drag or slide to look around.' };
  const drawn = footageFor(moment) ? '' : 'Redrawn in 360°. ';
  return {
    ...track, label: `Back at ${moment.stage} · 360°`, title: `You're back at *${moment.stage}.*`,
    body: `Night ${moment.night}, ${formatClock(moment.at)}, ${moment.artist}. ${drawn}Drag or slide to look around.`,
  };
}

function twinTrack({ twin, closestFan, fansCompared, outroNumbers: { sets } }: RecapData): Track {
  const track = { id: 'twin', label: 'Your festival twin', world: 12, Widget: TwinWidget };
  if (twin) return { ...track, title: 'Someone did *your exact festival.*', body: `${twin.sharedSets} of your ${plural(sets, 'set')}, the same as yours. Anonymous, both of you.` };
  if (closestFan) {
    return { ...track, title: 'Nobody did *your exact festival.*', body: `We compared you with ${plural(fansCompared ?? 1, 'fan')}. The closest one shares ${closestFan.sharedSets} of your ${plural(sets, 'set')}.` };
  }
  if (fansCompared) return { ...track, title: 'Your festival *was all yours.*', body: `We compared you with ${plural(fansCompared, 'fan')}. None of them shares a set with you.` };
  return {
    ...track, title: 'Still looking for *your twin.*',
    body: fansCompared === 0
      ? "You're the first one here. Open your recap again once more fans have made theirs."
      : 'Twins are found among fans who share their anonymous stats, from their own recap.',
  };
}

function mainCharacterTrack({ mainCharacter, artistCounts }: RecapData): Track {
  const track = { id: 'main', label: 'Your main character', world: 9, Widget: MainCharacterWidget };
  if (!mainCharacter) {
    return artistCounts.length > 1
      ? { ...track, title: 'No favourites. *An ensemble cast.*', body: 'You filmed your top artists the same. Nobody stole the show.' }
      : { ...track, title: `One name: *${artistCounts[0]?.name ?? 'the festival'}.*`, body: 'The only artist you filmed. Nobody else even auditioned.' };
  }
  const { mostFilmed, favourite, favouriteFrom } = mainCharacter;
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

function homeBaseTrack(d: RecapData): Track {
  const onPlan = d.zoneHours.filter((z) => d.plan.some((s) => s.name === z.stage));
  const track = { id: 'home', label: 'Your home base', world: 4, Widget: HomeBaseWidget };
  if (!onPlan.length) return { ...track, title: 'Home was *everywhere.*', body: 'No stage time we could put on the map.' };
  const share = onPlan[0].hours / onPlan.reduce((sum, z) => sum + z.hours, 0);
  const home = stageLabel(onPlan[0].stage);
  return {
    ...track,
    title: share > LOYAL ? `${home} stage *loyalist.*` : `${home} stage *was home.*`,
    body: `${Math.round(share * 100)}% of your stage time happened in one place. ${share > LOYAL ? 'Respect.' : 'The rest, you shared.'}`,
  };
}
