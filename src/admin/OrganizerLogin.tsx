import { useState, type FormEvent } from 'react';
import { loginError } from '../account/accounts';
import { login } from '../api';
import { clearSession } from '../session';
import { BpLogo } from '../ui/BpLogo';
import { WorldBackdrop } from '../ui/WorldBackdrop';
import { AdminButton, Field, TextInput } from './ui/components';

/** The organizer's login. After it, the page that was asked for opens. */
export function OrganizerLogin({ notice, onLogin }: { notice: string | null; onLogin: () => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(notice);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const session = await login(username, password);
      if (session.role === 'ORGANIZER') return onLogin();
      clearSession('FAN');
      setMessage('This account is for fans. The dashboard needs an organizer.');
    } catch (err) {
      setMessage(loginError(err));
    }
    setBusy(false);
  };

  return (
    <main className="admin grid min-h-dvh place-items-center">
      <WorldBackdrop world={2} light className="admin-world bright" />
      <form className="admin-card flex w-full max-w-md flex-col gap-4" onSubmit={(e) => void submit(e)}>
        <BpLogo className="admin-logo" />
        <p className="admin-kicker">Organizer</p>
        <h1 className="admin-big">Recap, <span className="admin-glow">Please!</span></h1>
        <Field label="Username">
          {(id) => <TextInput id={id} autoComplete="username" autoCapitalize="none" required maxLength={100}
            value={username} onChange={(e) => setUsername(e.target.value)} autoFocus />}
        </Field>
        <Field label="Password">
          {(id) => <TextInput id={id} type="password" autoComplete="current-password" required maxLength={72}
            value={password} onChange={(e) => setPassword(e.target.value)} />}
        </Field>
        {message && <p className="admin-field-error" role="alert">{message}</p>}
        <AdminButton type="submit" className="self-start" busy={busy}>{busy ? 'Logging in…' : 'Open dashboard'}</AdminButton>
      </form>
    </main>
  );
}
