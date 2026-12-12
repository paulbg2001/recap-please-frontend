// from prototype: .holo. The collectible card: on the Persona slide, the rarest-card slide and the profile.
import type { ReactNode } from 'react';
import type { Persona } from '../types';
import { Display } from '../ui/Display';
import { tiltHandlers } from './tilt';
import './PersonaCard.css';

/** children: what covers the card, like the scratch foil. */
export function PersonaCard({ persona: { name, line }, children }: { persona: Persona; children?: ReactNode }) {
  const words = name.split(' ');
  const long = words.some((word) => word.length > 7);
  const last = words.pop();

  return (
    <div className="holo" data-interactive {...tiltHandlers}>
      <div className="inner">
        <div className="moon" />
        <div>
          <Display className={long ? 'name long' : 'name'}>
            {words.join(' ')} <span className="text-green">{last}</span>
          </Display>
          <p>{line}</p>
        </div>
      </div>
      <div className="shine" />
      {children}
    </div>
  );
}
