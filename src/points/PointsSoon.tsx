// The start page of BP tokens and the raffle (M8): what it is, then into either.
import { Display } from '../ui/Display';
import { Hero } from '../ui/Hero';
import { SectionArt } from '../ui/SectionArt';
import { Tag } from '../ui/Tag';
import './PointsSoon.css';

const STEPS = [
  { title: 'Snap', text: 'the wheel, the booths', art: 'camera' },
  { title: 'Earn', text: 'tokens for each stop', art: 'token' },
  { title: 'Win', text: 'festival prizes', art: 'trophy' },
] as const;
const NAMES = ['Snap', 'Earn', 'Win', 'BP tokens'];

export function PointsSoon({ onBack }: { onBack: () => void }) {
  return (
    <Hero logo="none" names={NAMES} words={['Points &', 'prizes']} tag={<Tag>BP tokens</Tag>}>
      <p className="sub">Every token is a raffle ticket.</p>
      <ul className="soon-steps">
        {STEPS.map(({ title, text, art }, i) => (
          <li key={title} style={{ animationDelay: `${(.9 + i * .15).toFixed(2)}s` }}>
            <SectionArt name={art} />
            <Display as="h2" className="text-[9cqw] text-green">{title}</Display>
            <p>{text}</p>
          </li>
        ))}
      </ul>
      <div className="soon-go">
        <a className="btn" href="/tokens/raffle">Enter the raffle</a>
        <a className="btn glass" href="/tokens">Earn tokens</a>
      </div>
      <button type="button" className="linkbtn mx-auto mt-[1cqh] block" onClick={onBack}>Back home</button>
    </Hero>
  );
}
