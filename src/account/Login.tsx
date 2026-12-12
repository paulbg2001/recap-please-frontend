// The first page: a simulated sign-in (N6) or guest. What is typed here stays here: never sent, never stored.
import { useEffect, useState } from 'react';
import type { DemoAccount } from '../types';
import { findLogin, loadAccounts, type AccountsState } from './accounts';
import { LoginView } from './LoginView';

type LoginProps = { names: string[]; onLogin: (account: DemoAccount) => void; onGuest: () => void };

export function Login({ names, onLogin, onGuest }: LoginProps) {
  const [state, setState] = useState<AccountsState>({ status: 'loading' });
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [wrong, setWrong] = useState(false);

  useEffect(() => { void loadAccounts(setState); }, []);

  const onSubmit = () => {
    if (state.status !== 'ready') return;
    const account = findLogin(state.accounts, username, password);
    if (account) onLogin(account);
    else setWrong(true);
  };

  return (
    <LoginView
      state={state}
      names={names}
      username={username}
      password={password}
      wrong={wrong}
      onUsername={(value) => { setUsername(value); setWrong(false); }}
      onPassword={(value) => { setPassword(value); setWrong(false); }}
      onSubmit={onSubmit}
      onRetry={() => void loadAccounts(setState)}
      onGuest={onGuest}
    />
  );
}
