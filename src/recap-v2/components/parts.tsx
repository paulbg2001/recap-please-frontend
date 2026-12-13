// Small pieces used by several tracks and cards.
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import type { FestivalCard } from '../../types';
import { cardOf } from '../compute/festivalId';
import { useStory, type Thumb } from '../story';
import type { Animal, RecapData, Stat, Tier } from '../types';
import { animalSvg } from './animalArt';
import { clipLength } from './text';

const COUNT_MS = 1300;

/** Counts up while active and goes back to 0 when the track closes. Screen readers get the final number at once. */
export function CountUp({ to, active }: { to: number; active: boolean }) {
  const { reduced } = useStory();
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!active) return;
    const start = performance.now();
    let raf = requestAnimationFrame(function step(now) {
      const p = reduced ? 1 : Math.min(1, Math.max(0, now - start) / COUNT_MS);
      setValue(Math.round(to * (1 - (1 - p) ** 3)));
      if (p < 1) raf = requestAnimationFrame(step);
    });
    return () => {
      cancelAnimationFrame(raf);
      setValue(0);
    };
  }, [to, active, reduced]);
  return <><span aria-hidden="true">{value}</span><span className="v-sr">{to}</span></>;
}

export function Picture({ src, className = '' }: { src: string | null | undefined; className?: string }) {
  return <i className={`v-th ${className}`} style={src ? { backgroundImage: `url("${src}")` } : undefined} />;
}

export function Polaroid({ thumb, label, className = '', style }: { thumb?: Thumb; label?: string; className?: string; style?: CSSProperties }) {
  return (
    <div className={`v-pol ${thumb?.video ? 'v-vid' : ''} ${className}`} style={style}>
      <Picture src={thumb?.src} />
      {!!thumb?.seconds && <b className="v-dur">{clipLength(thumb.seconds)}</b>}
      <span>{label ?? thumb?.label}</span>
    </div>
  );
}

/** In place of a widget that needs the clips themselves: they are on the phone that picked them. */
export function NeedsClips({ title }: { title: string }) {
  const { shared, pickClips } = useStory();
  return (
    <div className="v-need v-glass">
      <b>{title}</b>
      <p>{shared ? 'These clips stayed on your friend\'s phone.' : 'Your clips are still in your camera roll. Pick them again to play this one.'}</p>
      <button type="button" className="v-pill v-main" onClick={pickClips}>{shared ? 'Make your own recap' : 'Pick my clips'}</button>
    </div>
  );
}

type Option = { value: string; text: ReactNode };

/** A question with buttons and a line that answers back. */
export function Pick({ label, title, options, value, reply, two = false, onPick }: {
  label: string; title?: string; options: Option[]; value: string | null; reply: string; two?: boolean; onPick: (value: string) => void;
}) {
  return (
    <div className={`v-pick v-glass ${two ? 'v-mpick' : ''}`} role="group" aria-label={label}>
      {title && <small>{title}</small>}
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onPick(o.value)}>{o.text}</button>
      ))}
      <div className="v-called" aria-live="polite">{reply}</div>
    </div>
  );
}

function Avatar({ animal, reduced }: { animal: Animal; reduced: boolean }) {
  const svg = useMemo(() => animalSvg(animal, reduced), [animal, reduced]);
  // Our own drawing, with nothing from the fan in it
  return <div className="v-av2" aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />;
}

const METAL: Record<Tier, string> = {
  Bronze: 'v-bronze', Silver: 'v-silver', Gold: 'v-gold', Platinum: 'v-plat', Diamond: 'v-dia', Legendary: 'v-leg', Mythic: 'v-myth',
};

export function StatBars({ stats, full }: { stats: Stat[]; full: boolean }) {
  return (
    <ul>
      {stats.map((s) => <li key={s.key}>{s.label}<i style={{ width: `${full ? s.value : 8}%` }} /><span>{s.text}</span></li>)}
    </ul>
  );
}

/** Avatar, nickname, rank and stats: the same on track 13, on the outro's card and in My Profile, which is outside the story. */
export function CardFace({ card: { name, animal, from, stats, rank }, year, full, reduced }: {
  card: FestivalCard; year: number; full: boolean; reduced: boolean;
}) {
  return (
    <>
      <div className="v-idh">
        <Avatar animal={animal} reduced={reduced} />
        <div className="v-nk">
          <small>AKA</small>
          <b>{name}</b>
          <span>{from}</span>
        </div>
      </div>
      {rank && (
        <div className={`v-stamp2 ${METAL[rank.tier]}`} role="img" aria-label={`Rank: ${rank.tier}, top ${rank.topPercent}%`}>
          <b>{rank.tier.toUpperCase()}</b>
          <span>TOP {rank.topPercent}% · BP {year}</span>
        </div>
      )}
      <StatBars stats={stats} full={full} />
    </>
  );
}

export function IdCard({ id, year, full }: { id: NonNullable<RecapData['festivalId']>; year: number; full: boolean }) {
  const { data, nickname, reduced } = useStory();
  return <CardFace card={cardOf(id, nickname, data.rawStats)} year={year} full={full} reduced={reduced} />;
}
