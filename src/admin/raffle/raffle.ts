// Pure helpers for /admin/raffle (M7), tested on their own.
import type { AdminPrize, PrizeInput, Raffle } from '../../types';

export const MAX_QUANTITY = 1000;
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

/** Why "Draw winners" can't run yet, or null when it can. The server checks prizes and entrants too. */
export function drawBlocker(raffle: Pick<Raffle, 'open' | 'entrants'>, prizes: AdminPrize[]): string | null {
  if (raffle.open) return 'Close the raffle first: nobody can enter while you draw.';
  if (!prizes.some((p) => p.active)) return 'Add an active prize first.';
  if (!raffle.entrants) return 'Nobody has entered yet.';
  return null;
}

/** "" = the server picks one. Only whole numbers a browser keeps exact, so a seed typed back gives the same draw. */
export function parseSeed(text: string): { seed: number | null } | { error: string } {
  const t = text.trim();
  if (!t) return { seed: null };
  if (!/^\d+$/.test(t) || !Number.isSafeInteger(Number(t))) return { error: 'A whole number, up to 16 digits.' };
  return { seed: Number(t) };
}

export function prizeProblem(p: PrizeInput): string | null {
  if (!p.name.trim()) return 'Give the prize a name.';
  if (p.name.length > 255) return 'The name is too long.';
  if ((p.description ?? '').length > 500) return 'The description is too long (500 characters at most).';
  if (!Number.isInteger(p.quantity) || p.quantity < 1 || p.quantity > MAX_QUANTITY) return `Quantity: 1 to ${MAX_QUANTITY}.`;
  return null;
}

export function imageProblem(file: { type: string; size: number }): string | null {
  if (file.type !== 'image/png' && file.type !== 'image/jpeg') return 'Use a PNG or JPEG image.';
  if (file.size > MAX_IMAGE_BYTES) return 'The image is over 2 MB.';
  return null;
}

/** Empty strings go out as null, like the backend keeps them. */
export function toInput(p: PrizeInput): PrizeInput {
  const clean = (s: string | null) => (s?.trim() ? s.trim() : null);
  return { name: p.name.trim(), description: clean(p.description), sponsor: clean(p.sponsor), quantity: p.quantity, active: p.active };
}

export const NEW_PRIZE: PrizeInput = { name: '', description: null, sponsor: null, quantity: 1, active: true };

/** The list with one item moved, for reordering by drag or with the arrows. */
export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** "2026-07-12T23:59:00" ↔ the value of <input type="datetime-local">, both on the festival's clock. */
export const toDateTimeInput = (iso: string | null) => (iso ? iso.slice(0, 16) : '');
export const fromDateTimeInput = (value: string) => (value ? `${value.slice(0, 16)}:00` : null);

/** "12 Jul, 21:30" */
export function formatWhen(iso: string): string {
  const [date, time] = iso.split('T');
  const [, m, d] = date.split('-').map(Number);
  const month = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1];
  return `${d} ${month}, ${time.slice(0, 5)}`;
}

/** How many winners a draw will have: one per unit of every active prize. */
export function unitsToDraw(prizes: AdminPrize[]): number {
  return prizes.filter((p) => p.active).reduce((n, p) => n + p.quantity, 0);
}
