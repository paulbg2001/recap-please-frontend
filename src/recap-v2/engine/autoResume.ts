// Autoplay stopped by a gesture starts again once the fan has scrolled and let go. The Pause button stays final.

/** Quiet time after the last scroll. */
export const RESUME_AFTER_MS = 1200;
/** Less than this is a tap (or autoplay's own last step), not a scroll. */
const MIN_SCROLL_PX = 4;

export class AutoResume {
  private readonly resume: () => void;
  /** Where the page was when the gesture stopped autoplay; null = nothing to resume. */
  private from: number | null = null;
  private moved = false;
  private held = false;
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

  /** A finger resting on the screen is still reading. */
  finger(down: boolean): void {
    this.held = down;
    if (down) clearTimeout(this.timer);
    else this.wait();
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
