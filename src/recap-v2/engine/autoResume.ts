// Autoplay stopped by a gesture starts again after a hold is let go, or after a scroll. A tap leaves it stopped,
// and the Pause button stays final.

/** Quiet time after the last scroll. */
export const RESUME_AFTER_MS = 1000;
/** Less than this is a tap (or autoplay's own last step), not a scroll. */
const MIN_SCROLL_PX = 4;
/** A finger resting this long is holding the story, not tapping it. */
export const HOLD_MS = 300;

export class AutoResume {
  private readonly resume: () => void;
  /** Where the page was when the gesture stopped autoplay; null = nothing to resume. */
  private from: number | null = null;
  private moved = false;
  private held = false;
  /** When the finger that stopped autoplay came down; null = this touch can't be a hold. */
  private holdSince: number | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(resume: () => void) {
    this.resume = resume;
  }

  /**
   * A gesture at scroll position y. playing: autoplay was still running. fresh: it has to scroll anew (a new touch
   * may be just a tap). A wheel or touchpad sends many in a row, the last ones barely moving: those keep what was scrolled.
   */
  interrupt(y: number, playing: boolean, fresh = false): void {
    if (!playing && this.from === null) return;
    if (playing || fresh) {
      this.from = y;
      this.moved = false;
    }
    this.wait();
  }

  scrolled(y: number): void {
    if (this.from === null) return;
    this.moved ||= Math.abs(y - this.from) > MIN_SCROLL_PX;
    this.wait();
  }

  /** A finger came down. control: on something that does its own thing when touched. */
  press(y: number, playing: boolean, control: boolean): void {
    this.interrupt(y, playing, true);
    // A finger resting on the screen is still reading
    clearTimeout(this.timer);
    this.held = true;
    this.holdSince = playing && !control ? Date.now() : null;
  }

  /** The finger slid: a scroll or a drag, not a hold. */
  drag(): void {
    this.holdSince = null;
  }

  /** The last finger lifted. */
  release(): void {
    this.held = false;
    const wasHold = this.holdSince !== null && !this.moved && Date.now() - this.holdSince >= HOLD_MS;
    this.holdSince = null;
    if (wasHold && this.from !== null) {
      this.from = null;
      this.resume();
    } else this.wait();
  }

  cancel(): void {
    clearTimeout(this.timer);
    this.from = null;
  }

  private wait(): void {
    clearTimeout(this.timer);
    if (this.from === null || !this.moved || this.held) return;
    this.timer = setTimeout(() => {
      this.from = null;
      this.resume();
    }, RESUME_AFTER_MS);
  }
}
