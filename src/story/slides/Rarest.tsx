// Right after Persona, when the fan's own cards can be ranked: the rarest one they hold. Added by withRarest (slides.ts).
import { formatDate } from '../../lib/format';
import { rarityLine, type RarestCard } from '../../profile/rarity';
import { Kicker } from '../../ui/Kicker';
import { PersonaCard } from '../PersonaCard';
import './Persona.css';

export function Rarest({ rarest: { card, percent } }: { rarest: RarestCard }) {
  return (
    <div className="s-persona">
      <Kicker className="rise">Your rarest card</Kicker>
      <p className="sub rise [--d:.1s]">{rarityLine(percent)} Earned {formatDate(card.earnedAt)}.</p>
      <div className="cardwrap rise [--d:.25s]"><PersonaCard persona={card.persona} /></div>
    </div>
  );
}
