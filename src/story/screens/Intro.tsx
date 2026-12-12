// from prototype: #intro, intro()
import { Button } from '../../ui/Button';
import { Display } from '../../ui/Display';
import { Tag } from '../../ui/Tag';
import './Intro.css';

type Props = {
  artists: string[];
  onPick: () => void;
  onDemo: () => void;
  shareStats: boolean;
  onShareStatsChange: (shareStats: boolean) => void;
  /** The picked demo profile (N6); null for guests. */
  accountName: string | null;
  onLogin: () => void;
  onLogout: () => void;
  onPoints: () => void;
};

const ROWS = ['outline', 'green', 'fill', 'outline', 'green', 'fill', 'outline'];
const WORDS = ['Recap,', 'Please!'];

export function Intro({
  artists, onPick, onDemo, shareStats, onShareStatsChange, accountName, onLogin, onLogout, onPoints,
}: Props) {
  let delay = .15;

  return (
    <section className="intro">
      <Display className="marquees" aria-hidden="true">
        {ROWS.map((style, i) => {
          const start = i % (artists.length || 1);
          const names = [...artists.slice(start), ...artists.slice(0, start)].join(' · ') + ' · ';
          return (
            <div key={i} className={`mq ${style}`}>
              <span>{names + names}</span>
            </div>
          );
        })}
      </Display>
      <div className="intro-top">
        {accountName && (
          <div className="intro-account">
            <span className="avatar" aria-hidden="true">{accountName[0]}</span>
            <span className="name">{accountName}</span>
            <button type="button" className="linkbtn" onClick={onLogout}>Log out</button>
          </div>
        )}
        <Button variant="glass" className="points" onClick={onPoints}>Points &amp; prizes</Button>
      </div>
      <div className="intro-body">
        <Tag>Beach, Please! 2026 · Costinești</Tag>
        <Display as="h1" className="title" aria-label={WORDS.join(' ')}>
          {WORDS.map((word, w) => (
            <span key={word} className={`word ${w ? 'hot' : ''}`} aria-hidden="true">
              {[...word].map((letter, k) => {
                delay += .06;
                // green letters also glitch, 1.6s after they land
                const animationDelay = w ? `${delay.toFixed(2)}s, ${(delay + 1.6).toFixed(2)}s` : `${delay.toFixed(2)}s`;
                return <span key={k} className="ch" style={{ animationDelay }}>{letter}</span>;
              })}
            </span>
          ))}
        </Display>
        <p className="sub">
          Your photos already know where you were. Pick your <b className="text-green">best 20 shots</b> and we
          rebuild your festival, set by set.
        </p>
        {!accountName && <Button variant="glass" className="login" onClick={onLogin}>Continue with Beach, Please!</Button>}
        <Button onClick={onPick}>Drop your photos</Button>
        <small>
          Photos never leave your phone.
          <button type="button" className="linkbtn" onClick={onDemo}>No photos handy? Try the demo</button>
        </small>
        <label className="consent">
          <input type="checkbox" checked={shareStats} onChange={(e) => onShareStatsChange(e.target.checked)} />
          Your stats help the festival, anonymously
        </label>
      </div>
    </section>
  );
}
