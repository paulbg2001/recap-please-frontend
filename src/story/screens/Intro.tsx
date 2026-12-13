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
};

export function Intro({ artists, onPick, onDemo, shareStats, onShareStatsChange }: Props) {
  return (
    <Hero names={artists} words={['Recap,', 'Please!']} tag={<Tag>Beach, Please! 2026 · Costinești</Tag>}>
      <p className="sub">
        Your photos and videos already know where you were. Add <b className="text-green">as many as you can</b> from the
        festival days: the more you pick, the more accurate (and funnier) your story gets.
      </p>
      <Button onClick={onPick}>Drop your shots</Button>
      <small>
        Photos and videos never leave your phone.
        <button type="button" className="linkbtn" onClick={onDemo}>Nothing handy? Try the demo</button>
      </small>
      <label className="consent">
        <input type="checkbox" checked={shareStats} onChange={(e) => onShareStatsChange(e.target.checked)} />
        Your stats help the festival, anonymously
      </label>
    </Hero>
  );
}
