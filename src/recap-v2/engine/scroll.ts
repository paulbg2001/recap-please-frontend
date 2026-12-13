// The scroll story's math (brief, section 4): everything on screen is a function of the scroll position.

/** heroH: the hero's height. chapterH: one track's spacer. tracks: how many. All measured from the real layout. */
export type Layout = { heroH: number; chapterH: number; tracks: number };

/** The share of a track spent reading; the rest is the way to the next world. */
const READING = .62;
/** The overlay is gone from here on. */
export const OVERLAY_END = .68;

export const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** index: -1 in the hero, 0 for the first track. local: 0–1 inside it. */
export function trackAt(y: number, { heroH, chapterH }: Layout): { index: number; local: number } {
  if (y < heroH) return { index: -1, local: 0 };
  const k = (y - heroH) / chapterH;
  return { index: Math.floor(k), local: k - Math.floor(k) };
}

/** 0 = hero, 1…n = tracks, n + 1 = outro; the fraction is the transition. */
export function sceneAt(y: number, layout: Layout): number {
  if (y < layout.heroH) return clamp01((y - layout.heroH * .25) / (layout.heroH * .75));
  const { index, local } = trackAt(y, layout);
  return Math.min(1 + index + (local < READING ? 0 : (local - READING) / (1 - READING)), layout.tracks + 1);
}

export const overlayOpacity = (local: number) => (local < OVERLAY_END ? clamp01(local / .05) * clamp01((OVERLAY_END - local) / .08) : 0);

/** Word j of a title is revealed. */
export const isWordShown = (local: number, j: number, words: number) => ((local - .02) / .26) * words > j;
export const isBodyShown = (local: number) => local > .22;
export const isWidgetShown = (local: number) => local > .12 && local < OVERLAY_END;

export const isReading = (y: number, layout: Layout) => {
  const { index, local } = trackAt(y, layout);
  return index >= 0 && index < layout.tracks && local < READING;
};

/** still: seconds without scrolling. calm: 0–1, how much the background has slowed down. */
export type Calm = { still: number; calm: number };
const STILL_SPEED = .3;
const STILL_AFTER_S = .5;

/** The background slows down while the fan reads, over about a second, and comes back with the scroll. */
export function stepCalm({ still, calm }: Calm, dt: number, velocity: number, reading: boolean): Calm {
  const next = Math.abs(velocity) < STILL_SPEED ? still + dt : 0;
  return { still: next, calm: calm + ((reading && next > STILL_AFTER_S ? 1 : 0) - calm) * (1 - .25 ** dt) };
}

/** Story time goes at full speed, or at 15% when calm. */
export const storySpeed = (calm: number) => 1 - .85 * calm;

/** The shader's two worlds and how far between them. */
export function worldsAt(scene: number, worlds: number[]): { from: number; to: number; mix: number } {
  const i = Math.min(Math.floor(scene), worlds.length - 1);
  return { from: worlds[i], to: worlds[Math.min(i + 1, worlds.length - 1)], mix: scene - i };
}

/** Where to scroll for track i to be open and readable. */
export const trackTop = (i: number, { heroH, chapterH }: Layout) => heroH + chapterH * (i + .3);

/** From the middle of a track to here everything on it is shown: a scroll that ends in between is left alone. */
const SETTLED_END = .6;
const SETTLED_START = .3;

/**
 * Where a scroll that ended at y should glide to, so it never rests between two slides; null = stay.
 * down: the way the fan was scrolling. The outro is an ordinary page and is left alone.
 */
export function snapTop(y: number, down: boolean, layout: Layout): number | null {
  const { heroH, chapterH, tracks } = layout;
  if (tracks === 0 || y >= heroH + chapterH * tracks) return null;
  if (y < heroH) {
    if (y <= heroH * .25) return null;
    return down ? trackTop(0, layout) : 0;
  }
  const { index, local } = trackAt(y, layout);
  // Half a percent of give: the page's position is rounded
  if (local >= SETTLED_START - .005 && local <= SETTLED_END) return null;
  const past = local > SETTLED_END;
  const next = down ? index + (past ? 1 : 0) : index - (past ? 0 : 1);
  if (next < 0) return 0;
  return next >= tracks ? heroH + chapterH * tracks : trackTop(next, layout);
}
