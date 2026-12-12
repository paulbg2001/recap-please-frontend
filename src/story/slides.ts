import { Hours } from './slides/Hours';
import type { SlideDef } from './StoryPlayer';

/** Final order: hours, quiz, sets, crowd, stages, late, peak, persona, play, final (B2–B4 add the rest). */
export const SLIDES: SlideDef[] = [
  { key: 'hours', duration: 6500, Component: Hours },
];
