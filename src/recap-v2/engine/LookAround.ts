// Where the fan looks in the 360° world (track 08). Angles in radians, 0 = the stage.

const IDLE_MS = 4500;

/** Any angle → −π…π. */
export function wrap(angle: number): number {
  const turn = 2 * Math.PI;
  return ((((angle + Math.PI) % turn) + turn) % turn) - Math.PI;
}

export class LookAround {
  yaw = 0;
  target = 0;
  full = true;
  private lastInput = -Infinity;
  private readonly now: () => number;

  constructor(now: () => number = () => performance.now()) {
    this.now = now;
  }

  /** In 180° mode the view stops at the sides. */
  private limit(angle: number): number {
    return this.full ? angle : Math.max(-Math.PI / 2, Math.min(Math.PI / 2, angle));
  }

  lookAt(angle: number): void {
    this.target = this.limit(angle);
    this.lastInput = this.now();
  }

  /** The slider's angle, the short way round. */
  turnTo(angle: number): void {
    this.lookAt(this.yaw + wrap(angle - wrap(this.yaw)));
  }

  setFull(full: boolean): void {
    this.full = full;
    this.yaw = wrap(this.yaw);
    this.lookAt(wrap(this.target));
  }

  /** time: real seconds. After a while without input, the view sways by itself. */
  step(dt: number, time: number, sway: boolean): void {
    if (sway && this.now() - this.lastInput > IDLE_MS) this.target = Math.sin(time * .18) * (this.full ? .7 : .5);
    this.yaw += (this.target - this.yaw) * (1 - .004 ** dt);
  }
}
