// from prototype: #intro, intro()
import { Button } from '../../ui/Button';
import { Hero } from '../../ui/Hero';
import { Tag } from '../../ui/Tag';

type Props = {
  artists: string[];
  onPick: () => void;
  onDemo: () => void;
  shareStats: boolean;
  onShareStatsChange: (shareStats: boolean) => void;
  /** True once a demo profile is picked (N6): no need to offer it again. */
  signedIn: boolean;
  onLogin: () => void;
};

export function Intro({ artists, onPick, onDemo, shareStats, onShareStatsChange, signedIn, onLogin }: Props) {
  return (
    <Hero names={artists} words={['Recap,', 'Please!']} tag={<Tag>Beach, Please! 2026 · Costinești</Tag>}>
      <p className="sub">
        Your photos already know where you were. Pick your <b className="text-green">best 20 shots</b> and we
        rebuild your festival, set by set.
      </p>
      {!signedIn && <Button variant="glass" className="login" onClick={onLogin}>Continue with Beach, Please!</Button>}
      <Button onClick={onPick}>Drop your photos</Button>
      <small>
        Photos never leave your phone.
        <button type="button" className="linkbtn" onClick={onDemo}>No photos handy? Try the demo</button>
      </small>
      <label className="consent">
        <input type="checkbox" checked={shareStats} onChange={(e) => onShareStatsChange(e.target.checked)} />
        Your stats help the festival, anonymously
      </label>
    </Hero>
  );
}
