import { Crowd } from './slides/Crowd';
import { Final } from './slides/Final';
import { Hours } from './slides/Hours';
import { Late } from './slides/Late';
import { Peak } from './slides/Peak';
import { Persona } from './slides/Persona';
import { Playlist } from './slides/Playlist';
import { Quiz } from './slides/Quiz';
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
