// /admin (C4): what the festival sees. Token first; nothing from the data shows without it.
// /admin?sample: the same dashboard on sample numbers (no token, clearly labelled), for the pitch until A4 lands.
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { ApiError, getConcertStats, getHeatmap, getReach } from '../api';
import type { ConcertStat, Heatmap, Reach } from '../types';
import { getToken, isSimulated, setSimulated, setToken } from './adminToken';
import { DemoTools } from './DemoTools';
import { HeatmapGrid } from './HeatmapGrid';
import { ProgramUpload } from './ProgramUpload';
import { ReachRow } from './ReachRow';
import { SAMPLE_CONCERTS, SAMPLE_HEATMAP, SAMPLE_REACH } from './sampleStats';
import { TopConcerts } from './TopConcerts';
import './admin.css';

type Section<T> = { status: 'loading' } | { status: 'ok'; data: T } | { status: 'missing' } | { status: 'error' };
type Stats = { reach: Section<Reach>; concerts: Section<ConcertStat[]>; heatmap: Section<Heatmap> };

const LOADING: Stats = { reach: { status: 'loading' }, concerts: { status: 'loading' }, heatmap: { status: 'loading' } };
const SAMPLE = new URLSearchParams(location.search).has('sample');
const SAMPLE_STATS: Stats = {
  reach: { status: 'ok', data: SAMPLE_REACH },
  concerts: { status: 'ok', data: SAMPLE_CONCERTS },
  heatmap: { status: 'ok', data: SAMPLE_HEATMAP },
};

function section<T>(result: PromiseSettledResult<T>): Section<T> {
  if (result.status === 'fulfilled') return { status: 'ok', data: result.value };
  return result.reason instanceof ApiError && result.reason.status === 404 ? { status: 'missing' } : { status: 'error' };
}

const unauthorized = (result: PromiseSettledResult<unknown>) =>
  result.status === 'rejected' && result.reason instanceof ApiError && result.reason.status === 401;

export function AdminPage() {
  const [token, setTokenState] = useState(() => (SAMPLE ? 'sample' : getToken()));
  const [gateMessage, setGateMessage] = useState<string | null>(null);
  const [stats, setStats] = useState<Stats>(SAMPLE ? SAMPLE_STATS : LOADING);
  const [simulated, setSimulatedState] = useState(isSimulated);
  // Bumped after the demo tools change the data, to load the stats again
  const [version, setVersion] = useState(0);

  const logout = useCallback((message: string | null) => {
    setToken(null);
    setTokenState(null);
    setGateMessage(message);
  }, []);

  useEffect(() => {
    if (!token || SAMPLE) return;
    let cancelled = false;
    Promise.allSettled([getReach(token), getConcertStats(token), getHeatmap(token)]).then((results) => {
      if (cancelled) return;
      if (results.some(unauthorized)) return logout("That token doesn't open anything. Check it and try again.");
      const [reach, concerts, heatmap] = results;
      setStats({ reach: section(reach), concerts: section(concerts), heatmap: section(heatmap) });
    });
    return () => { cancelled = true; };
  }, [token, version, logout]);

  if (!token) {
    return (
      <main className="admin grid place-items-center">
        <TokenGate message={gateMessage} onSubmit={(t) => { setToken(t); setGateMessage(null); setTokenState(t); }} />
      </main>
    );
  }

  const markSimulated = (on: boolean) => {
    setSimulated(on);
    setSimulatedState(on);
    setStats(LOADING);
    setVersion((v) => v + 1);
  };

  return (
    <main className="admin">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="admin-kicker">Beach, Please! 2026 · Costinești</p>
          <h1 className="admin-big mt-2">Recap, <span className="admin-glow">Please!</span> <span className="text-mute">· Organizer</span></h1>
        </div>
        <div className="flex items-center gap-3">
          {(SAMPLE || simulated) && (
            <span className="rounded-full bg-[#2a2410] px-3 py-1.5 text-[.8em] font-bold text-[#ffd36e]">
              {SAMPLE ? 'Sample data' : 'Data: simulated'}
            </span>
          )}
          {!SAMPLE && <button type="button" className="admin-btn glass" onClick={() => logout(null)}>Log out</button>}
        </div>
      </header>

      <Load section={stats.reach} what="Reach">{(reach) => <ReachRow reach={reach} />}</Load>

      <div className="admin-grid mt-[inherit]" style={{ marginTop: 'clamp(14px, 1.4vw, 24px)' }}>
        <Load section={stats.concerts} what="Concert audiences">{(concerts) => <TopConcerts stats={concerts} />}</Load>
        <div className="flex flex-col gap-[clamp(14px,1.4vw,24px)]">
          <Load section={stats.heatmap} what="Heatmap">{(heatmap) => <HeatmapGrid heatmap={heatmap} />}</Load>
          {!SAMPLE && <ProgramUpload token={token} onUnauthorized={() => logout('Your session ended. Enter the token again.')} />}
          {!SAMPLE && <DemoTools token={token} onChanged={markSimulated} onUnauthorized={() => logout('Your session ended. Enter the token again.')} />}
        </div>
      </div>
    </main>
  );
}

function Load<T>({ section, what, children }: { section: Section<T>; what: string; children: (data: T) => ReactNode }) {
  if (section.status === 'ok') return <>{children(section.data)}</>;
  const text = section.status === 'loading' ? 'Loading…'
    : section.status === 'missing' ? `${what}: not available yet.`
    : `${what}: couldn't load. Refresh to try again.`;
  return <div className="admin-card text-mute" role="status">{text}</div>;
}

function TokenGate({ message, onSubmit }: { message: string | null; onSubmit: (token: string) => void }) {
  const [value, setValue] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (value.trim()) onSubmit(value.trim());
  };
  return (
    <form className="admin-card flex w-full max-w-md flex-col gap-4" onSubmit={submit}>
      <p className="admin-kicker">Organizer</p>
      <h1 className="admin-big">Recap, <span className="admin-glow">Please!</span></h1>
      <label className="flex flex-col gap-2">
        <span className="text-[.9em] text-mute">Admin token</span>
        <input className="admin-input" type="password" autoComplete="off" value={value} onChange={(e) => setValue(e.target.value)} autoFocus />
      </label>
      {message && <p className="text-[.9em] font-semibold text-[#ff8a8a]" role="alert">{message}</p>}
      <button type="submit" className="admin-btn self-start" disabled={!value.trim()}>Open dashboard</button>
    </form>
  );
}
