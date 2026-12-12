import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { ApiError } from '../api';
import type { RecapSnapshot } from '../types';
import { loadHistory, onHistoryChange, savedHistory, syncHistory } from './history';

/** expired: the account has to log in again. */
export type HistorySync = 'loading' | 'ready' | 'failed' | 'expired';

function subscribe(listener: () => void): () => void {
  const stop = onHistoryChange(listener);
  window.addEventListener('storage', listener);   // a recap made in another tab
  return () => { stop(); window.removeEventListener('storage', listener); };
}

/**
 * The fan's recaps as they are now: a save that ends while this is on screen shows up right away.
 * account: also brings what the account has on the backend. A guest has nothing there to come back to: each tab is a new one.
 */
export function useHistory(profile: string, account: boolean): { history: RecapSnapshot[]; sync: HistorySync; retry: () => void } {
  const read = () => savedHistory(profile);
  const saved = useSyncExternalStore(subscribe, read, read);
  const [sync, setSync] = useState<HistorySync>(account ? 'loading' : 'ready');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!account) return;
    let cancelled = false;
    syncHistory(profile, () => !cancelled).then(
      () => { if (!cancelled) setSync('ready'); },
      (e: unknown) => { if (!cancelled) setSync(e instanceof ApiError && e.status === 401 ? 'expired' : 'failed'); },
    );
    return () => { cancelled = true; };
  }, [profile, account, attempt]);

  return {
    // eslint-disable-next-line react-hooks/exhaustive-deps -- saved is what loadHistory reads
    history: useMemo(() => loadHistory(profile), [profile, saved]),
    sync,
    retry: useCallback(() => { setSync('loading'); setAttempt((n) => n + 1); }, []),
  };
}
