// The simulated sign-in (N6): in our own look, with no password and no connection to the festival.
import { useEffect, useState } from 'react';
import type { DemoAccount } from '../types';
import { loadAccounts, type AccountsState } from './accounts';
import { LoginView } from './LoginView';

type LoginProps = { names: string[]; onSelect: (account: DemoAccount) => void; onBack: () => void };

export function Login({ names, onSelect, onBack }: LoginProps) {
  const [state, setState] = useState<AccountsState>({ status: 'loading' });

  useEffect(() => { void loadAccounts(setState); }, []);

  return <LoginView state={state} names={names} onRetry={() => void loadAccounts(setState)} onSelect={onSelect} onBack={onBack} />;
}
