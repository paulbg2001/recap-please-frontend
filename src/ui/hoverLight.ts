// One listener for every surface that lights up and leans toward the mouse. The look is in motion.css.
import { reducedMotion } from './reducedMotion';

const SURFACES = [
  '.home-card', '.soon-steps li', '.profile-panel', '.tk-row', '.tk-prize-card',
  '.admin-card', '.raffle-prize', '.btn', '.admin-btn',
].join(',');
/** Degrees at the edge of the surface. */
const LEAN = 9;

/** Mouse only: a finger has no hover. Returns the clean-up. */
export function hoverLight(root: HTMLElement): () => void {
  if (!matchMedia('(hover: hover)').matches || reducedMotion()) return () => {};
  const move = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    // Nested surfaces (a button in a card) are all lit
    let el = (e.target as Element).closest<HTMLElement>(SURFACES);
    while (el) {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      el.style.setProperty('--hx', `${(x * 100).toFixed(1)}%`);
      el.style.setProperty('--hy', `${(y * 100).toFixed(1)}%`);
      el.style.setProperty('--lean-x', `${((.5 - y) * LEAN).toFixed(2)}deg`);
      el.style.setProperty('--lean-y', `${((x - .5) * LEAN).toFixed(2)}deg`);
      el = el.parentElement?.closest<HTMLElement>(SURFACES) ?? null;
    }
  };
  root.addEventListener('pointermove', move, { passive: true });
  return () => root.removeEventListener('pointermove', move);
}
