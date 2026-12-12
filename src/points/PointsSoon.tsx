// Placeholder for N8: no points, wallet or raffle exist yet.
import { Button } from '../ui/Button';
import { Display } from '../ui/Display';
import { Hero } from '../ui/Hero';
import { Tag } from '../ui/Tag';
import './PointsSoon.css';

const STEPS = [
  { title: 'Snap', text: 'the wheel, the booths' },
  { title: 'Earn', text: 'points for each stop' },
  { title: 'Win', text: 'festival prizes' },
];
const NAMES = ['Snap', 'Earn', 'Win', 'Coming soon'];

export function PointsSoon({ onBack }: { onBack: () => void }) {
  return (
    <Hero names={NAMES} words={['Points &', 'prizes']} tag={<Tag>Coming soon</Tag>}>
      <p className="sub">Nothing to collect yet. Here's the plan.</p>
      <ul className="soon-steps">
        {STEPS.map(({ title, text }, i) => (
          <li key={title} style={{ animationDelay: `${(.9 + i * .15).toFixed(2)}s` }}>
            <Display as="h2" className="text-[9cqw] text-green">{title}</Display>
            <p>{text}</p>
          </li>
        ))}
      </ul>
      <Button onClick={onBack}>Back to recap</Button>
    </Hero>
  );
}
