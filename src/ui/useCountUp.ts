// from prototype: countUp
import { useEffect, useState } from 'react';
import { reducedMotion } from './reducedMotion';

/** Counts from 0 to `to` with an ease-out, starting on mount. */
export function useCountUp(to: number, ms = 1200): number {
  const [value, setValue] = useState(0);

  useEffect(() => {
    const t0 = performance.now();
    const duration = reducedMotion() ? 0 : ms;
    let raf = requestAnimationFrame(function step(now) {
      const p = duration ? Math.min(1, Math.max(0, now - t0) / duration) : 1;
      setValue(Math.round(to * (1 - (1 - p) ** 3)));
      if (p < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [to, ms]);

  return value;
}
