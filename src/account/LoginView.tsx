import type { DemoAccount } from '../types';
import { Button } from '../ui/Button';
import { Hero } from '../ui/Hero';
import { Progress } from '../ui/Progress';
import { accountLabel, type AccountsState } from './accounts';
import { DemoBanner } from './DemoBanner';

type LoginViewProps = {
  state: AccountsState;
  names: string[];
  onRetry: () => void;
  onSelect: (account: DemoAccount) => void;
  onBack: () => void;
};

export function LoginView({ state, names, onRetry, onSelect, onBack }: LoginViewProps) {
  return (
    <Hero names={names} words={["Who's", 'raving?']} top={<DemoBanner />}>
      <p className="sub">Pick a demo profile. Photos without GPS only count on nights its ticket was scanned.</p>
      <div className="flex min-h-[30cqw] flex-col justify-end gap-[1.5cqh]">
        {state.status === 'loading' && (
          <div role="status" className="flex flex-col gap-[2cqh] text-[3.6cqw] text-mute">
            Loading profiles…
            <Progress value={null} />
          </div>
        )}
        {state.status === 'error' && (
          <>
            <p role="alert" className="text-[4cqw]">{state.message}</p>
            <Button onClick={onRetry}>Try again</Button>
          </>
        )}
        {state.status === 'ready' && state.accounts.map((account) => (
          <Button key={account.id} variant="glass" className="truncate" onClick={() => onSelect(account)}>
            {accountLabel(account)}
          </Button>
        ))}
      </div>
      <button type="button" className="linkbtn mx-auto mt-[1cqh] block" onClick={onBack}>Back, stay a guest</button>
    </Hero>
  );
}
