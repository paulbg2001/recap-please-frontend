// The fan's twin notifications: loaded when a screen that shows them opens, answered from My Profile.
import { useCallback, useEffect, useState } from 'react';
import { answerTwin, getTwinInbox } from '../api';
import type { TwinInbox } from '../types';

export type TwinInboxState = {
  /** null until loaded, or when it can't be. */
  inbox: TwinInbox | null;
  answer: (id: number, accept: boolean) => Promise<void>;
};

export function useTwinInbox(enabled: boolean): TwinInboxState {
  const [inbox, setInbox] = useState<TwinInbox | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    getTwinInbox().then((loaded) => { if (!cancelled) setInbox(loaded); }, () => { /* nothing to show */ });
    return () => { cancelled = true; };
  }, [enabled]);

  const answer = useCallback(async (id: number, accept: boolean) => {
    setInbox(await answerTwin(id, accept));
  }, []);

  return { inbox, answer };
}
