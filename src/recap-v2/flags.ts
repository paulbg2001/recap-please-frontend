// Feature flags of the scroll story. What wins, in order: the address, this device, the build.

type Flag = 'recap.v2' | 'recap.priorityAccess';

const BUILD: Record<Flag, string | undefined> = {
  'recap.v2': import.meta.env.VITE_RECAP_V2,
  'recap.priorityAccess': import.meta.env.VITE_RECAP_PRIORITY_ACCESS,
};
const DEFAULT: Record<Flag, boolean> = { 'recap.v2': true, 'recap.priorityAccess': false };

const parse = (value: string | null | undefined) => (value === 'true' ? true : value === 'false' ? false : null);

function saved(flag: Flag): string | null {
  try { return localStorage.getItem(flag); } catch { return null; }
}

export function isOn(flag: Flag): boolean {
  return parse(saved(flag)) ?? parse(BUILD[flag]) ?? DEFAULT[flag];
}

/** ?recap=v1 or ?recap=v2, remembered, so that a phone without dev tools can switch too. */
export function recapV2(search = location.search): boolean {
  const asked = new URLSearchParams(search).get('recap');
  if (asked !== 'v1' && asked !== 'v2') return isOn('recap.v2');
  const on = asked === 'v2';
  try { localStorage.setItem('recap.v2', String(on)); } catch { /* this visit only */ }
  return on;
}
