// from prototype: .s-hours, enter.hours
import { useEffect, useState } from 'react';
import type { SlideProps } from '../../types';
import { Display } from '../../ui/Display';
import { Kicker } from '../../ui/Kicker';
import './Hours.css';

export function Hours({ recap, active }: SlideProps) {
  const { nights } = recap.festival;
  const hours = Math.round(recap.totalMinutes / 60);
  // under half an hour we show minutes, never "0 hours"
  const value = hours || recap.totalMinutes;
  const unit = `${hours ? 'hour' : 'minute'}${value === 1 ? '' : 's'}`;
  const [rolled, setRolled] = useState(false);

  useEffect(() => {
    if (!active) return;
    // two frames, so the columns are painted at 0 before they start rolling
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => setRolled(true));
    });
    return () => cancelAnimationFrame(raf);
  }, [active]);

  const word = `${nights} days · ${nights} nights · `;

  return (
    <>
      <Display className="bgword" aria-hidden="true">{word + word}</Display>
      <Kicker className="rise">You were there for</Kicker>
      <Display className="odo" role="img" aria-label={String(value)}>
        {[...String(value)].map((digit, k) => (
          <div
            key={k}
            className="col"
            aria-hidden="true"
            style={{
              transitionDelay: `${k * .25}s`,
              transform: rolled ? `translateY(-${(20 + Number(digit)) * .86}em)` : undefined,
            }}
          >
            {Array.from({ length: 30 }, (_, n) => <span key={n}>{n % 10}</span>)}
          </div>
        ))}
      </Display>
      <Display className="unit rise [--d:.5s]">{unit}</Display>
      <p className="sub rise [--d:.9s]">
        in front of a stage. {hours > 24 ? "That's more than a full day" : "That's a lot"} of bass, sand and screaming every lyric.
      </p>
    </>
  );
}
