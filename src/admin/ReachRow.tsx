import type { Reach } from '../types';
import { Figure } from './Figure';

export function ReachRow({ reach }: { reach: Reach }) {
  return (
    <section className="grid grid-cols-2 gap-[clamp(14px,1.4vw,24px)] lg:grid-cols-4" aria-label="Reach">
      <Figure label="Recaps created" value={reach.recaps} />
      <Figure label="Shared to story" value={reach.shares} />
      <Figure label="Link visits" value={reach.linkVisits} />
      <Figure label="Story views" value={reach.estimatedViews} note="estimated" hot />
    </section>
  );
}
