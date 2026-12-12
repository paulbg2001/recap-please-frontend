// Set after "Simulate", cleared after "Clear": the header says the data is simulated. For this tab only.
const KEY = 'admin:simulated';

export function isSimulated(): boolean {
  try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; }
}

export function setSimulated(on: boolean): void {
  try {
    if (on) sessionStorage.setItem(KEY, '1');
    else sessionStorage.removeItem(KEY);
  } catch {
    // private mode: the label is gone after a reload
  }
}
