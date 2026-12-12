import { Crowd } from './slides/Crowd';
import { Final } from './slides/Final';
import { Hours } from './slides/Hours';
import { Persona } from './slides/Persona';
import { Quiz } from './slides/Quiz';
import { Sets } from './slides/Sets';
import type { SlideDef } from './StoryPlayer';

/** Final order: hours, quiz, sets, crowd, stages, late, peak, persona, play, final (B4 adds the rest). */
export const SLIDES: SlideDef[] = [
  { key: 'hours', duration: 6500, Component: Hours },
  { key: 'quiz', duration: 0, Component: Quiz },
  { key: 'sets', duration: 0, Component: Sets },
  { key: 'crowd', duration: 0, Component: Crowd },
  { key: 'persona', duration: 0, Component: Persona },
  { key: 'final', duration: 0, Component: Final },
];
