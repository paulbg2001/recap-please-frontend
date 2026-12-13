// Tells when the fan's own scroll has ended, so the page can settle on a slide. A finger that stays keeps its place.

/** Quiet this long and the scroll has ended. A touch before that keeps the page where it is. */
export const SNAP_AFTER_MS = 150;
/** Less than this is a tap, not a scroll. */
const MIN_SCROLL_PX = 4;

export class SnapTimer {
  private readonly settle: (y: number, down: boolean) => void;
  /** Where this scroll started; null = no scroll of the fan's to settle. */
  private from: number | null = null;
  private y = 0;
  private movedAt: number | null = null;
  private held = false;
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(settle: (y: number, down: boolean) => void) {
    this.settle = settle;
  }

  /** A wheel or a scroll key at position y. */
  gesture(y: number): void {
    this.from ??= y;
  }

  press(y: number): void {
    this.cancel();
    this.held = true;
    this.from = y;
  }

  release(): void {
    this.held = false;
    // Never scrolled, or rested there long enough: that's where the fan wants to be
    if (this.movedAt === null || Date.now() - this.movedAt >= SNAP_AFTER_MS) this.cancel();
    else this.wait();
  }

  scrolled(y: number): void {
    if (this.from === null || Math.abs(y - this.from) <= MIN_SCROLL_PX) return;
    this.y = y;
    this.movedAt = Date.now();
    this.wait();
  }

  cancel(): void {
    clearTimeout(this.timer);
    this.from = null;
    this.movedAt = null;
  }

  private wait(): void {
    clearTimeout(this.timer);
    if (this.held) return;
    this.timer = setTimeout(() => {
      const down = this.y > this.from!;
      this.cancel();
      this.settle(this.y, down);
    }, SNAP_AFTER_MS);
  }
}
