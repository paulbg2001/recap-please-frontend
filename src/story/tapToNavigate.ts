export const STORY_TAP = 'storytap';
/** Dispatch from inside a slide to start the story over. */
export const STORY_RESTART = 'storyrestart';

export type TapStart = { x: number; y: number; t: number };

/** Left 30% goes back, the rest goes forward. */
export function tapDirection(clientX: number, left: number, width: number): -1 | 1 {
  return clientX - left < width * .3 ? -1 : 1;
}

/**
 * For large draggable areas (marked data-interactive): a short tap still navigates, like anywhere else in the story.
 * Call on pointerup with what you saved on pointerdown (t = performance.now()).
 */
export function tapToNavigate(start: TapStart, event: { clientX: number; clientY: number; target: EventTarget }) {
  if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10 || performance.now() - start.t > 250) return;
  (event.target as Element).dispatchEvent(new CustomEvent(STORY_TAP, { detail: event.clientX, bubbles: true }));
}
