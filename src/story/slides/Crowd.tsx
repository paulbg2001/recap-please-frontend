// from prototype: .s-crowd, enter.crowd, lockGuess
import { useEffect, useState } from 'react';
import type { SlideProps } from '../../types';
import { Button } from '../../ui/Button';
import { buzz } from '../../ui/buzz';
import { confetti } from '../../ui/confetti';
import { Display } from '../../ui/Display';
import { Kicker } from '../../ui/Kicker';
import { crowdVerdict, duelHeights } from '../crowd';
import './Crowd.css';

const VERDICTS = { on: ['Spot', 'on.'], close: ['So', 'close.'], far: ['Not even', 'close.'] } as const;

export function Crowd({ recap }: SlideProps) {
  const { yourSets, averageSets, percentile } = recap.crowd;
  const [guess, setGuess] = useState(7);
  const [locked, setLocked] = useState(false);
  const [grown, setGrown] = useState(false);
  const verdict = crowdVerdict(guess, averageSets);
  const heights = duelHeights(yourSets, averageSets);

  useEffect(() => {
    if (!locked) return;
    // two frames, so the columns are painted at 0 before they grow
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => setGrown(true));
    });
    return () => cancelAnimationFrame(raf);
  }, [locked]);

  function lock() {
    setLocked(true);
    buzz(verdict === 'on' ? [20, 40, 20] : 15);
    const frame = document.querySelector('[data-app-frame]');
    if (verdict === 'on' && frame) confetti(frame.clientWidth / 2, frame.clientHeight / 2, 160);
  }

  const [lead, accent] = VERDICTS[verdict];

  return (
    <div className="s-crowd">
      <Kicker className="rise">You vs. the crowd</Kicker>
      <Display as="h2" className="rise [--d:.1s]">
        How many sets did the <span className="text-green">average fan</span> catch?
      </Display>
      {!locked ? (
        <div className="guess-box rise [--d:.25s]">
          <Display className="guess">{guess}</Display>
          <input
            type="range"
            min={1}
            max={20}
            value={guess}
            className="range"
            aria-label="Your guess"
            data-interactive
            // arrows move the slider, not the story
            onKeyDown={(e) => e.stopPropagation()}
            onChange={(e) => {
              setGuess(Number(e.target.value));
              buzz(4);
            }}
          />
          <Button interactive onClick={lock}>Lock it in</Button>
        </div>
      ) : (
        <div aria-live="polite">
          <div className="duel">
            {([['You', yourSets, heights.you, ''], ['Average fan', averageSets, heights.avg, 'avg']] as const)
              .map(([label, sets, height, kind]) => (
                <div key={label} className={`col-bar ${kind}`}>
                  <div className="track">
                    <Display>{sets}</Display>
                    <i style={{ height: grown ? `${height * .72}%` : 0 }} />
                  </div>
                  <span>{label}</span>
                </div>
              ))}
          </div>
          <Display className="verdict">{lead} <span className="text-green">{accent}</span></Display>
          <p className="sub">
            {yourSets < averageSets ? 'Quality over quantity. You picked your sets.' : (
              <>You out-raved <b className="text-green">{percentile}%</b> of fans at {recap.festival.name} {recap.festival.year}.</>
            )}
          </p>
        </div>
      )}
    </div>
  );
}
