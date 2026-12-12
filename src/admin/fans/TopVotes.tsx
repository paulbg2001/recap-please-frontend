// The overview's glance at the vote: the five most wanted names, and the way to the rest.
import type { ArtistVotes } from '../../types';
import { useAdmin } from '../AdminContext';
import { formatCount } from '../stats';

export function TopVotes({ results }: { results: ArtistVotes[] }) {
  const { navigate } = useAdmin();
  const top = results.filter((r) => r.votes != null).slice(0, 5);
  return (
    <section className="admin-card" aria-label="Most wanted next year">
      <div className="flex items-baseline justify-between gap-4">
        <p className="admin-kicker">Most wanted next year</p>
        <button type="button" className="text-[.85em] font-semibold text-green" onClick={() => navigate('fans')}>All votes →</button>
      </div>
      {!top.length && <p className="mt-4 text-mute">{results.length ? 'Every name has fewer than 10 votes so far.' : 'No votes yet.'}</p>}
      <ol className="mt-4 flex flex-col gap-2">
        {top.map((r, i) => (
          <li key={r.artist} className="flex items-baseline gap-3">
            <span className={`font-display text-[1.2em] ${i === 0 ? 'text-green' : 'text-mute'}`}>{i + 1}</span>
            <span className="min-w-0 flex-1 truncate font-bold">{r.artist}</span>
            <span className="tabular-nums text-mute">{formatCount(r.votes!)} votes</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
