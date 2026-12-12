// The admin token, for this tab only: sessionStorage, sent as X-Admin-Token.
const KEY = 'admin:token';
const SIMULATED_KEY = 'admin:simulated';

function read(key: string): string | null {
  try { return sessionStorage.getItem(key); } catch { return null; }
}

function write(key: string, value: string | null): void {
  try {
    if (value == null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, value);
  } catch {
    // private mode: the token lives until the page reloads
  }
}

export const getToken = () => read(KEY);
export const setToken = (token: string | null) => write(KEY, token);

/** Set after "Simulate", cleared after "Clear": the header says the data is simulated. */
export const isSimulated = () => read(SIMULATED_KEY) === '1';
export const setSimulated = (on: boolean) => write(SIMULATED_KEY, on ? '1' : null);
