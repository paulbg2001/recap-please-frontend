import { useEffect, useRef, type ReactNode } from 'react';
import { Glow } from './Glow';
import { Grain } from './Grain';
import { hoverLight } from './hoverLight';
import { Toast } from './Toast';
import { WorldBackdrop } from './WorldBackdrop';
import './ui.css';
import './motion.css';

/** The 9:16 frame (#app in the prototype). All cqw/cqh sizes are relative to it. world: the story's world behind it. */
export function AppFrame({ children, world }: { children: ReactNode; world?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => (ref.current ? hoverLight(ref.current) : undefined), []);

  return (
    <div className="app-wrap">
      <div ref={ref} className="app" data-app-frame>
        {world !== undefined && <><WorldBackdrop world={world} /><div className="world-shade" /></>}
        <Glow />
        {children}
        <Toast />
        <Grain />
      </div>
    </div>
  );
}
