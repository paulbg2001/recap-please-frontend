// Shared pure helpers: every screen formats hours, durations and nights through here, never inline.

/** 160 → "2h 40m", 45 → "45m", 120 → "2h". */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

/** "2026-07-11T05:12:00" → "05:12". Times are festival-local, so this only reads the text. */
export function formatClock(at: string): string {
  return at.slice(11, 16);
}

/** 1 → "1 night", 2 → "2 nights". */
export function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}
