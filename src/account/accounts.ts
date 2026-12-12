// The simulated Beach, Please! accounts (N6): pure functions, no React.
import { ApiError } from '../api';
import type { DemoAccount } from '../types';

/** "Alex — GA, 3 nights" */
export function accountLabel({ name, ticket, nights }: DemoAccount): string {
  return `${name} — ${ticket}, ${nights.length} ${nights.length === 1 ? 'night' : 'nights'}`;
}

export function loginError(e: unknown): string {
  if (e instanceof ApiError && e.status === 401) return 'Wrong username or password.';
  if (e instanceof ApiError && e.code === 'NETWORK') return "Can't reach the festival right now. Try again.";
  return "Couldn't log in. Try again.";
}
