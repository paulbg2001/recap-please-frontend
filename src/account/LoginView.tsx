import { Button } from '../ui/Button';
import { Hero } from '../ui/Hero';
import { DEMO_PASSWORD, usernameOf, type AccountsState } from './accounts';
import { DemoBanner } from './DemoBanner';
import './LoginView.css';

type LoginViewProps = {
  state: AccountsState;
  names: string[];
  username: string;
  password: string;
  /** The last try matched no demo user. */
  wrong: boolean;
  onUsername: (value: string) => void;
  onPassword: (value: string) => void;
  onSubmit: () => void;
  onRetry: () => void;
  onGuest: () => void;
};

export function LoginView({
  state, names, username, password, wrong, onUsername, onPassword, onSubmit, onRetry, onGuest,
}: LoginViewProps) {
  return (
    <Hero names={names} words={['Recap,', 'Please!']} top={<DemoBanner />}>
      <form className="login-form" onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
        {/* Autofill off: nobody's real festival password belongs in a demo */}
        <input
          aria-label="Username" placeholder="Username" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false}
          required value={username} onChange={(e) => onUsername(e.target.value)}
        />
        <input
          aria-label="Password" placeholder="Password" type="password" autoComplete="new-password"
          required value={password} onChange={(e) => onPassword(e.target.value)}
        />
        <div className="login-hint">
          {state.status === 'loading' && <p role="status">Loading demo users…</p>}
          {state.status === 'error' && (
            <>
              <p role="alert" className="wrong">{state.message}</p>
              <button type="button" className="linkbtn" onClick={onRetry}>Try again</button>
            </>
          )}
          {state.status === 'ready' && (wrong ? (
            <p role="alert" className="wrong">Not a demo user. The password is “{DEMO_PASSWORD}”.</p>
          ) : (
            <p>Demo users: <b>{state.accounts.map(usernameOf).join(', ')}</b> · password: <b>{DEMO_PASSWORD}</b></p>
          ))}
        </div>
        <Button type="submit" disabled={state.status !== 'ready'}>Log in</Button>
      </form>
      <Button variant="glass" className="mt-[1.5cqh]" onClick={onGuest}>Continue as guest</Button>
    </Hero>
  );
}
