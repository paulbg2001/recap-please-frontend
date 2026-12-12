// /admin (C4): what the festival sees. Organizer login first; nothing from the data shows without it.
// /admin?sample: the same dashboard on sample numbers (no login, clearly labelled), for the pitch until A4 lands.
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { loginError } from '../account/accounts';
import { ApiError, getConcertStats, getHeatmap, getReach, login } from '../api';
import { clearSession, getSession } from '../session';
import type { ConcertStat, Heatmap, Reach } from '../types';
import { DemoTools } from './DemoTools';
import { HeatmapGrid } from './HeatmapGrid';
import { ProgramUpload } from './ProgramUpload';
import { ReachRow } from './ReachRow';
import { SAMPLE_CONCERTS, SAMPLE_HEATMAP, SAMPLE_REACH } from './sampleStats';
import { isSimulated, setSimulated } from './simulated';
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

const SESSION_ENDED = 'Your session ended. Log in again.';

const unauthorized = (result: PromiseSettledResult<unknown>) =>
  result.status === 'rejected' && result.reason instanceof ApiError && result.reason.status === 401;

export function AdminPage() {
  const [loggedIn, setLoggedIn] = useState(() => SAMPLE || getSession('ORGANIZER') !== null);
  const [gateMessage, setGateMessage] = useState<string | null>(null);
  const [stats, setStats] = useState<Stats>(SAMPLE ? SAMPLE_STATS : LOADING);
  const [simulated, setSimulatedState] = useState(isSimulated);
  // Bumped after the demo tools change the data, to load the stats again
  const [version, setVersion] = useState(0);

  const logout = useCallback((message: string | null) => {
    clearSession('ORGANIZER');
    setLoggedIn(false);
    setGateMessage(message);
  }, []);

  useEffect(() => {
    if (!loggedIn || SAMPLE) return;
    let cancelled = false;
    Promise.allSettled([getReach(), getConcertStats(), getHeatmap()]).then((results) => {
      if (cancelled) return;
      if (results.some(unauthorized)) return logout(SESSION_ENDED);
      const [reach, concerts, heatmap] = results;
      setStats({ reach: section(reach), concerts: section(concerts), heatmap: section(heatmap) });
    });
    return () => { cancelled = true; };
  }, [loggedIn, version, logout]);

  if (!loggedIn) {
    return (
      <main className="admin grid place-items-center">
        <OrganizerLogin notice={gateMessage} onLogin={() => { setGateMessage(null); setStats(LOADING); setLoggedIn(true); }} />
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
          {!SAMPLE && <ProgramUpload onUnauthorized={() => logout(SESSION_ENDED)} />}
          {!SAMPLE && <DemoTools onChanged={markSimulated} onUnauthorized={() => logout(SESSION_ENDED)} />}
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

function OrganizerLogin({ notice, onLogin }: { notice: string | null; onLogin: () => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(notice);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const session = await login(username, password);
      if (session.role === 'ORGANIZER') return onLogin();
      clearSession('FAN');
      setMessage('This account is for fans. The dashboard needs an organizer.');
    } catch (err) {
      setMessage(loginError(err));
    }
    setBusy(false);
  };

  return (
    <form className="admin-card flex w-full max-w-md flex-col gap-4" onSubmit={(e) => void submit(e)}>
      <p className="admin-kicker">Organizer</p>
      <h1 className="admin-big">Recap, <span className="admin-glow">Please!</span></h1>
      <label className="flex flex-col gap-2">
        <span className="text-[.9em] text-mute">Username</span>
        <input className="admin-input" autoComplete="username" autoCapitalize="none" required maxLength={100}
          value={username} onChange={(e) => setUsername(e.target.value)} autoFocus />
      </label>
      <label className="flex flex-col gap-2">
        <span className="text-[.9em] text-mute">Password</span>
        <input className="admin-input" type="password" autoComplete="current-password" required maxLength={72}
          value={password} onChange={(e) => setPassword(e.target.value)} />
      </label>
      {message && <p className="text-[.9em] font-semibold text-[#ff8a8a]" role="alert">{message}</p>}
      <button type="submit" className="admin-btn self-start" disabled={busy}>{busy ? 'Logging in…' : 'Open dashboard'}</button>
    </form>
  );
}
