import { createElement } from 'react';
import type { RarestCard } from '../profile/rarity';
import { Crowd } from './slides/Crowd';
import { Final } from './slides/Final';
import { Hours } from './slides/Hours';
import { Late } from './slides/Late';
import { Peak } from './slides/Peak';
import { Persona } from './slides/Persona';
import { Playlist } from './slides/Playlist';
import { Quiz } from './slides/Quiz';
import { Rarest } from './slides/Rarest';
import { Sets } from './slides/Sets';
import { Stages } from './slides/Stages';
import type { SlideDef } from './StoryPlayer';

export const SLIDES: SlideDef[] = [
  { key: 'hours', duration: 6500, Component: Hours },
  { key: 'quiz', duration: 0, Component: Quiz },
  { key: 'sets', duration: 0, Component: Sets },
  { key: 'crowd', duration: 0, Component: Crowd },
  { key: 'stages', duration: 0, Component: Stages },
  { key: 'late', duration: 0, Component: Late },
  { key: 'peak', duration: 7500, Component: Peak },
  { key: 'persona', duration: 0, Component: Persona },
  { key: 'play', duration: 9000, Component: Playlist },
  { key: 'final', duration: 0, Component: Final },
];

/** The story of the fan's own recap, with their rarest card after Persona. Without a ranking, the story as it always was. */
export function withRarest(slides: SlideDef[], rarest: RarestCard | null): SlideDef[] {
  if (!rarest) return slides;
  const slide: SlideDef = { key: 'rarest', duration: 0, Component: () => createElement(Rarest, { rarest }) };
  return slides.flatMap((s) => (s.key === 'persona' ? [s, slide] : [s]));
}
