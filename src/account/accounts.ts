// The simulated Beach, Please! account (N6): pure functions, no React.
import { ApiError, getDemoAccounts } from '../api';
import type { CreateRecapRequest, DemoAccount, PhotoPoint } from '../types';

export type AccountsState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; accounts: DemoAccount[] };

/** "Alex — GA, 3 nights" */
export function accountLabel({ name, ticket, nights }: DemoAccount): string {
  return `${name} — ${ticket}, ${nights.length} ${nights.length === 1 ? 'night' : 'nights'}`;
}

/** Shown on the login page. Only a demo prop: it protects nothing. */
export const DEMO_PASSWORD = 'demo';

export function usernameOf(account: DemoAccount): string {
  return account.name.toLowerCase();
}

export function findLogin(accounts: DemoAccount[], username: string, password: string): DemoAccount | null {
  if (password !== DEMO_PASSWORD) return null;
  return accounts.find((a) => usernameOf(a) === username.trim().toLowerCase()) ?? null;
}

/** Also the retry. Without an answer there is no one to log in: never a made-up list. */
export async function loadAccounts(onState: (state: AccountsState) => void): Promise<void> {
  onState({ status: 'loading' });
  try {
    const accounts = await getDemoAccounts();
    onState(accounts.length ? { status: 'ready', accounts } : { status: 'error', message: 'No demo profiles right now.' });
  } catch (e) {
    const offline = e instanceof ApiError && e.code === 'NETWORK';
    onState({ status: 'error', message: offline ? "Can't reach the demo profiles right now." : "Couldn't load the demo profiles." });
  }
}

/** accountId is only there when the fan picked a profile. */
export function recapRequest(
  photos: PhotoPoint[], choices: Record<string, number>, shareStats: boolean, account: DemoAccount | null,
): CreateRecapRequest {
  return { photos, choices, shareStats, ...(account && { accountId: account.id }) };
}
