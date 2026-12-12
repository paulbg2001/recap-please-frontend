// The demo moment (M7): full screen, the winners one by one, big, with confetti; then all of them, the seed and the CSV.
// Only masked emails here: the full ones are in the downloaded CSV alone.
import { useEffect, useRef, useState } from 'react';
import type { AdminPrize, RaffleDraw } from '../../types';
import { WorldBackdrop } from '../../ui/WorldBackdrop';
import { confetti } from '../../ui/confetti';
import { AdminButton } from '../ui/components';
import { formatCount } from '../stats';
import { formatWhen } from './raffle';

const STEP_MS = 2600;

type Props = {
  draw: RaffleDraw;
  prizes: AdminPrize[];
  /** false when an old draw is opened from the history: straight to the list, no show. */
  live: boolean;
  onDownload: () => void;
  onClose: () => void;
};

export function DrawReveal({ draw, prizes, live, onDownload, onClose }: Props) {
  // 0: drawing, 1..n: winner n on stage, n + 1: all of them
  const n = draw.winners.length;
  const [shown, setShown] = useState(live ? 0 : n + 1);
  const box = useRef<HTMLDivElement>(null);
  const done = shown > n;
  const image = new Map(prizes.map((p) => [p.id, p.imageUrl]));

  // One more winner every few seconds, with a burst for each
  useEffect(() => {
    if (done) return;
    const timer = setTimeout(() => setShown((s) => s + 1), shown === 0 ? 900 : STEP_MS);
    return () => clearTimeout(timer);
  }, [shown, done]);

  useEffect(() => {
    const el = box.current;
    if (!live || !el || shown === 0 || shown > n) return;
    confetti(el.clientWidth / 2, el.clientHeight * 0.4, 140);
  }, [shown, live, n]);

  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if ((e.key === ' ' || e.key === 'ArrowRight') && !done) { e.preventDefault(); setShown((s) => s + 1); }
    };
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  }, [done, onClose]);

  const current = !done && shown > 0 ? draw.winners[shown - 1] : null;

  return (
    <div ref={box} className="raffle-reveal" data-app-frame role="dialog" aria-modal="true" aria-label="Raffle winners">
      <WorldBackdrop world={done ? 8 : 2} light className="raffle-reveal-world" />
      <button type="button" className="raffle-reveal-close" onClick={onClose} aria-label="Close">×</button>

      {!done && (
        <div className="raffle-reveal-stage" aria-live="assertive">
          {current ? (
            <div key={shown} className="raffle-reveal-winner">
              <p className="admin-kicker">Winner {shown} of {n}</p>
              {image.get(current.prizeId) && <img src={image.get(current.prizeId)!} alt="" className="raffle-reveal-img" />}
              <p className="raffle-reveal-prize">{current.prize}</p>
              <p className="raffle-reveal-email">{current.emailMasked}</p>
              <p className="raffle-reveal-tickets">{formatCount(current.tickets)} tickets</p>
            </div>
          ) : (
            <p className="raffle-reveal-prize">Drawing…</p>
          )}
          <button type="button" className="raffle-reveal-skip" onClick={() => setShown(n + 1)}>Show all</button>
        </div>
      )}

      {done && (
        <div className="raffle-reveal-all">
          <p className="admin-kicker">{formatWhen(draw.at)} · {formatCount(draw.entrants)} entrants · {formatCount(draw.ticketsTotal)} tickets</p>
          <h2 className="raffle-reveal-title">The winners</h2>
          <ol className="raffle-reveal-list">
            {draw.winners.map((w, i) => (
              <li key={`${w.walletId}-${i}`}>
                <span className="raffle-reveal-list-prize">{w.prize}</span>
                <span>{w.emailMasked}</span>
                <span className="text-mute tabular-nums">{formatCount(w.tickets)} tickets</span>
              </li>
            ))}
          </ol>
          <p className="raffle-reveal-seed">Seed <strong className="tabular-nums">{draw.seed}</strong> · the same seed on the same entries gives the same winners</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <AdminButton onClick={onDownload}>Download winners (CSV)</AdminButton>
            <AdminButton variant="secondary" onClick={onClose}>Close</AdminButton>
          </div>
          <p className="raffle-reveal-warn">Contains personal data. Don't share it.</p>
        </div>
      )}
    </div>
  );
}
