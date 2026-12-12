// After the login or guest choice: one big button per section.
import { accountLabel } from '../account/accounts';
import type { DemoAccount } from '../types';
import { Display } from '../ui/Display';
import { Hero } from '../ui/Hero';
import { SectionArt } from '../ui/SectionArt';
import { Tag } from '../ui/Tag';
import './Home.css';

type HomeProps = {
  /** null = guest. */
  account: DemoAccount | null;
  names: string[];
  onRecap: () => void;
  onPoints: () => void;
  onProfile: () => void;
  /** Back to the login page; also signs out. */
  onLeave: () => void;
  /** Set after leaving a story for this page: back to where it was. */
  onResume?: () => void;
};

export function Home({ account, names, onRecap, onPoints, onProfile, onLeave, onResume }: HomeProps) {
  return (
    <Hero logo="inline" names={names} words={['Hey,', account?.name ?? 'raver']} tag={<Tag>{account ? `Demo · ${accountLabel(account)}` : 'Guest'}</Tag>}>
      <div className="home-sections">
        <button type="button" className="home-card main" onClick={onRecap}>
          <Display as="h2">My recap</Display>
          <p>Your best 20 shots, rebuilt set by set.</p>
          <SectionArt name="vinyl" />
        </button>
        <button type="button" className="home-card" onClick={onPoints}>
          <Display as="h2">Points &amp; prizes</Display>
          <p>Earn BP tokens, win festival prizes.</p>
          <SectionArt name="token" />
        </button>
        <button type="button" className="home-card" onClick={onProfile}>
          <Display as="h2">My Profile</Display>
          <p>Your cards, your nights, your years.</p>
          <SectionArt name="cards" />
        </button>
      </div>
      <div className="mt-[1.5cqh] flex justify-center">
        {onResume && <button type="button" className="linkbtn home-resume" onClick={onResume}>← Back to the recap</button>}
        <button type="button" className="linkbtn" onClick={onLeave}>{account ? 'Log out' : 'Log in instead'}</button>
      </div>
    </Hero>
  );
}
