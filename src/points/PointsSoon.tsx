// Placeholder for N8: no points, wallet or raffle exist yet.
import { Button } from '../ui/Button';
import { Display } from '../ui/Display';
import { Kicker } from '../ui/Kicker';

export function PointsSoon({ onBack }: { onBack: () => void }) {
  return (
    <section className="absolute inset-0 z-[2] flex flex-col justify-end px-[7cqw] pb-[9cqh]">
      <Kicker>Points &amp; prizes</Kicker>
      <Display as="h1" className="mt-[2cqh] text-[19cqw] leading-[.95]">
        Coming <span className="text-green">soon</span>
      </Display>
      <p className="sub mt-[3cqh]">Nothing to collect yet. Your recap is ready when you are.</p>
      <Button className="mt-[5cqh] w-full" onClick={onBack}>Back</Button>
    </section>
  );
}
