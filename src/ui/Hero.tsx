// from prototype: #intro, intro(). The look of the login, home and sections: moving rows, falling letters, content.
import type { ReactNode } from 'react';
import { BpLogo } from './BpLogo';
import { Display } from './Display';
import './Hero.css';

type HeroProps = {
  /** Words that run behind the title. */
  names: string[];
  /** Two lines; the second one is green. */
  words: [string, string];
  children: ReactNode;
  tag?: ReactNode;
  /** The BP logo: large above the tag, or small next to it when the screen is full. */
  logo?: 'large' | 'inline' | 'none';
  /** At the top of the screen, over the moving rows. */
  top?: ReactNode;
};

const ROWS = ['outline', 'green', 'fill', 'outline', 'green', 'fill', 'outline'];

export function Hero({ names, words, children, tag, top, logo = 'large' }: HeroProps) {
  let delay = .15;

  return (
    <section className="hero">
      <Display className="marquees" aria-hidden="true">
        {ROWS.map((style, i) => {
          const start = i % (names.length || 1);
          const row = [...names.slice(start), ...names.slice(0, start)].join(' · ') + ' · ';
          return (
            <div key={i} className={`mq ${style}`}>
              <span>{row + row}</span>
            </div>
          );
        })}
      </Display>
      {top && <div className="hero-top">{top}</div>}
      <div className="hero-body">
        {logo === 'large' && <BpLogo size="large" />}
        {logo === 'inline' ? <div className="hero-mark"><BpLogo />{tag}</div> : tag}
        <Display as="h1" className="title" aria-label={words.join(' ')}>
          {words.map((word, w) => (
            <span key={word} className={`word ${w ? 'hot' : ''}`} aria-hidden="true">
              {[...word].map((letter, k) => {
                delay += .06;
                // green letters also glitch, 1.6s after they land
                const animationDelay = w ? `${delay.toFixed(2)}s, ${(delay + 1.6).toFixed(2)}s` : `${delay.toFixed(2)}s`;
                return <span key={k} className="ch" style={{ animationDelay }}>{letter === ' ' ? '\u00a0' : letter}</span>;
              })}
            </span>
          ))}
        </Display>
        {children}
      </div>
    </section>
  );
}
