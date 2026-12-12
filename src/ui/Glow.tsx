import { useEffect, useRef } from 'react';

/** Green light that follows the pointer over the parent element. */
export function Glow() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const frame = ref.current?.parentElement;
    if (!frame) return;
    const move = (e: PointerEvent) => {
      const r = frame.getBoundingClientRect();
      frame.style.setProperty('--gx', `${((e.clientX - r.left) / r.width) * 100}%`);
      frame.style.setProperty('--gy', `${((e.clientY - r.top) / r.height) * 100}%`);
    };
    frame.addEventListener('pointermove', move);
    return () => frame.removeEventListener('pointermove', move);
  }, []);

  return <div ref={ref} className="glow" aria-hidden="true" />;
}
