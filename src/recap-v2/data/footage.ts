// The 360° videos the organizer filmed, for track 08. Without one for the fan's concert, the drawn stage stays.

export type Footage = {
  /** As in the program. */
  artist: string;
  stage: string;
  /** Festival night, from 1. */
  night: number;
  /**
   * An equirectangular (2:1) MP4 or WebM, at most 3840 × 1920: a file of ours (public/360/… is served at /360/…)
   * or an https address that allows CORS.
   */
  src: string;
  /** Where the stage is in the picture, in degrees to the right of its middle. */
  front?: number;
};

export const FOOTAGE: Footage[] = [];

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export function footageFor(set: { artist: string; stage: string; night: number } | undefined, list: Footage[] = FOOTAGE): Footage | undefined {
  return set && list.find((f) => f.night === set.night && same(f.artist, set.artist) && same(f.stage, set.stage));
}
