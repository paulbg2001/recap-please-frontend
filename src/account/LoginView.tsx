import { Button } from '../ui/Button';
import { Hero } from '../ui/Hero';
import { DemoBanner } from './DemoBanner';
import './LoginView.css';

type LoginViewProps = {
  names: string[];
  username: string;
  password: string;
  busy: boolean;
  error: string | null;
  onUsername: (value: string) => void;
  onPassword: (value: string) => void;
  onSubmit: () => void;
  onGuest: () => void;
};

export function LoginView({
  names, username, password, busy, error, onUsername, onPassword, onSubmit, onGuest,
}: LoginViewProps) {
  return (
    <Hero names={names} words={['Recap,', 'Please!']} top={<DemoBanner />}>
      <form className="login-form" onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
        {/* Autofill off: nobody's real festival password belongs in a demo */}
        <input
          aria-label="Username" placeholder="Username" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false}
          required maxLength={100} value={username} onChange={(e) => onUsername(e.target.value)}
        />
        <input
          aria-label="Password" placeholder="Password" type="password" autoComplete="new-password"
          required maxLength={72} value={password} onChange={(e) => onPassword(e.target.value)}
        />
        <div className="login-hint">
          {error
            ? <p role="alert" className="wrong">{error}</p>
            : <p>Demo users: <b>alex, maria</b> · password: <b>demo</b></p>}
        </div>
        <Button type="submit" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</Button>
      </form>
      <Button variant="glass" className="mt-[1.5cqh]" onClick={onGuest}>Continue as guest</Button>
    </Hero>
  );
}
