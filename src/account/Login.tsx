// The first page: log in with a demo account (N6) or go on as a guest. The password is never stored.
import { useState } from 'react';
import { login } from '../api';
import type { Session } from '../types';
import { loginError } from './accounts';
import { LoginView } from './LoginView';

type LoginProps = {
  names: string[];
  onLogin: (session: Session) => void;
  onGuest: () => void;
};

export function Login({ names, onLogin, onGuest }: LoginProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async () => {
    setBusy(true);
    setError(null);
    try {
      onLogin(await login(username, password));
    } catch (e) {
      setError(loginError(e));
      setBusy(false);
    }
  };

  return (
    <LoginView
      names={names}
      username={username}
      password={password}
      busy={busy}
      error={error}
      onUsername={setUsername}
      onPassword={setPassword}
      onSubmit={() => void onSubmit()}
      onGuest={onGuest}
    />
  );
}
