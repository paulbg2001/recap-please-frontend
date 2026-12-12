// Small moving drawings for the home cards and the points steps. Alive on their own, wilder on hover (SectionArt.css).
import type { CSSProperties, ReactNode } from 'react';
import './SectionArt.css';

export type ArtName = 'vinyl' | 'token' | 'cards' | 'camera' | 'trophy';

const RAYS = Array.from({ length: 8 }, (_, i) => i * 45);

const ART: Record<ArtName, ReactNode> = {
  vinyl: (
    <>
      <g className="art-spin">
        <circle cx="50" cy="46" r="38" fill="#050505" />
        {[33, 28, 23].map((r) => <circle key={r} cx="50" cy="46" r={r} fill="none" stroke="currentColor" strokeOpacity=".35" strokeDasharray={`${r * 1.6} ${r * .6}`} />)}
        <circle cx="50" cy="46" r="13" fill="var(--color-pink)" />
        <path d="M50 33a13 13 0 0 1 13 13h-13z" fill="var(--color-ink)" />
        <circle cx="50" cy="46" r="2.5" fill="#050505" />
      </g>
      <g className="art-eq" fill="currentColor">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => <rect key={i} x={16 + i * 10} y="72" width="6" height="24" rx="2" style={{ animationDelay: `${-i * .23}s` }} />)}
      </g>
    </>
  ),
  token: (
    <>
      <g className="art-rays" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
        {RAYS.map((a) => <path key={a} d="M50 4v8" transform={`rotate(${a} 50 50)`} />)}
      </g>
      <g className="art-flip">
        <circle cx="50" cy="50" r="31" fill="var(--color-green-3)" stroke="currentColor" strokeWidth="3" />
        <circle cx="50" cy="50" r="24" fill="none" stroke="currentColor" strokeOpacity=".6" strokeWidth="1.5" strokeDasharray="3 3" />
        <text x="50" y="60" textAnchor="middle" fill="var(--color-ink)" fontFamily="var(--font-display)" fontSize="27">BP</text>
      </g>
    </>
  ),
  cards: (
    <>
      {[-1, 0, 1].map((i) => (
        <g key={i} className="art-card" style={{ '--i': i } as CSSProperties}>
          <rect x="30" y="18" width="40" height="60" rx="6" fill="#0c0e0c" stroke={i === 1 ? 'var(--color-pink)' : 'currentColor'} strokeWidth="2.5" />
          <circle cx="50" cy="38" r="9" fill="none" stroke="currentColor" strokeWidth="2.5" strokeDasharray="36 60" />
          <path d="M37 60h26M37 67h16" stroke="var(--color-ink)" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      ))}
    </>
  ),
  camera: (
    <>
      <path d="M12 32h18l7-11h26l7 11h18v50H12z" fill="#0c0e0c" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
      <g className="art-spin" stroke="currentColor" strokeWidth="2.5" fill="none">
        <circle cx="50" cy="56" r="17" />
        {[0, 60, 120, 180, 240, 300].map((a) => <path key={a} d="M50 39l10 17" transform={`rotate(${a} 50 56)`} />)}
      </g>
      <circle className="art-flash" cx="78" cy="42" r="4" fill="var(--color-ink)" />
    </>
  ),
  trophy: (
    <>
      <g className="art-rays" stroke="var(--color-pink)" strokeWidth="3" strokeLinecap="round">
        {RAYS.map((a) => <path key={a} d="M50 2v7" transform={`rotate(${a} 50 46)`} />)}
      </g>
      <g className="art-hop" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        <path d="M31 24c-14-2-14 20 4 22M69 24c14-2 14 20-4 22" fill="none" />
        <path d="M30 18h40c0 24-6 38-20 38S30 42 30 18z" fill="var(--color-green-3)" />
        <path d="M50 56v16M36 80h28M41 72h18v8H41z" fill="#0c0e0c" />
      </g>
    </>
  ),
};

export function SectionArt({ name }: { name: ArtName }) {
  return <svg className="art" viewBox="0 0 100 100" aria-hidden="true">{ART[name]}</svg>;
}
