import type { ReactNode } from 'react';
import { Glow } from './Glow';
import { Grain } from './Grain';
import { Toast } from './Toast';
import './ui.css';

/** The 9:16 frame (#app in the prototype). All cqw/cqh sizes are relative to it. */
export function AppFrame({ children }: { children: ReactNode }) {
  return (
    <div className="app-wrap">
      <div className="app" data-app-frame>
        <Glow />
        {children}
        <Toast />
        <Grain />
      </div>
    </div>
  );
}
