// from prototype: scratchAndTilt (tilt)
import type { PointerEvent } from 'react';

/** Leans the element ±12° toward the finger and moves the shine. CSS reads --rx, --ry, --mx, --my. */
function tilt(e: PointerEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width;
  const y = (e.clientY - r.top) / r.height;
  const { style } = e.currentTarget;
  style.setProperty('--ry', `${(x - .5) * 24}deg`);
  style.setProperty('--rx', `${(.5 - y) * 24}deg`);
  style.setProperty('--mx', `${x * 100}%`);
  style.setProperty('--my', `${y * 100}%`);
}

function level(e: PointerEvent<HTMLElement>) {
  e.currentTarget.style.setProperty('--rx', '0deg');
  e.currentTarget.style.setProperty('--ry', '0deg');
}

export const tiltHandlers = { onPointerMove: tilt, onPointerLeave: level };
