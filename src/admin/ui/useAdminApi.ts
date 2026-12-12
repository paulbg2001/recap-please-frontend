import { useCallback, useState } from 'react';
import { ApiError } from '../../api';
import { useAdmin } from '../AdminContext';

export const SESSION_ENDED = 'Your session ended. Log in again.';

/** The backend's message when it names the problem (400, 409), a plain one otherwise. */
export function errorMessage(e: unknown, fallback = "That didn't work. Try again."): string {
  if (e instanceof ApiError && (e.status === 400 || e.status === 404 || e.status === 409 || e.status === 422)
      && !e.code.startsWith('HTTP_')) return e.code;
  if (e instanceof ApiError && e.code === 'NETWORK') return "Can't reach the server. Check the connection and try again.";
  return fallback;
}

/**
 * Calls the admin API with a busy flag and an error message. A 401 anywhere ends the session and shows the login;
 * the caller gets undefined.
 */
export function useAdminApi() {
  const { logout } = useAdmin();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async <T,>(call: () => Promise<T>, fallback?: string): Promise<T | undefined> => {
    setBusy(true);
    setError(null);
    try {
      return await call();
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) logout(SESSION_ENDED);
      else setError(errorMessage(e, fallback));
      return undefined;
    } finally {
      setBusy(false);
    }
  }, [logout]);

  return { run, busy, error, setError };
}
