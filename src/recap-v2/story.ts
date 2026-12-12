// What every track can read and change. One story = one recap, until the fan leaves the screen.
import { createContext, useContext } from 'react';
import type { FestivalMap } from '../types';
import type { LookAround } from './engine/LookAround';
import type { RecapData } from './types';

/** A picked photo or video. src: an upright picture of it, or null when this browser can't decode it. */
export type Thumb = { id: string; src: string | null; label: string; video: boolean; seconds: number | null };

export type Story = {
  recapId: string;
  data: RecapData;
  /** The organizer's map; null until it arrives, or when it can't. */
  festivalMap: FestivalMap | null;
  demo: boolean;
  /** Someone else's recap, opened from a link. */
  shared: boolean;
  thumb: (id: string | undefined) => Thumb | undefined;
  files: Map<string, File>;
  look: LookAround;
  reduced: boolean;
  /** The clips of the Replay and of the 15-second cut. */
  keepers: string[];
  setKeepers: (ids: string[]) => void;
  /** The clip the fan is asked about, kept after the answer so that it can be changed. */
  question: RecapData['unplacedClip'];
  answer: (clipId: string, slotId: number) => void;
  song: string | null;
  setSong: (title: string) => void;
  remembered: boolean;
  setRemembered: (yes: boolean) => void;
  /** Index into data.festivalId.nicknames. */
  nickname: number;
  reroll: () => void;
  vote: string | null;
  /** Rejects when the vote didn't get through. */
  sendVote: (artist: string) => Promise<void>;
};

export const StoryContext = createContext<Story | null>(null);

export function useStory(): Story {
  const story = useContext(StoryContext);
  if (!story) throw new Error('useStory outside RecapStory');
  return story;
}

/** active: the track is open and its widget is on screen; animations start on it, and start over on the next visit. */
export type WidgetProps = { active: boolean };
