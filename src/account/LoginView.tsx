import type { DemoAccount } from '../types';
import { Button } from '../ui/Button';
import { Display } from '../ui/Display';
import { Kicker } from '../ui/Kicker';
import { Progress } from '../ui/Progress';
import { accountLabel, type AccountsState } from './accounts';

type LoginViewProps = {
  state: AccountsState;
  onRetry: () => void;
  onSelect: (account: DemoAccount) => void;
  onBack: () => void;
};

export function LoginView({ state, onRetry, onSelect, onBack }: LoginViewProps) {
  return (
    <section className="absolute inset-0 z-[2] flex flex-col px-[7cqw] pb-[calc(5cqh+env(safe-area-inset-bottom))] pt-[calc(5cqh+env(safe-area-inset-top))]">
      <p role="note" className="rounded-[4cqw] bg-surface p-[4cqw] text-[3.4cqw] font-semibold leading-[1.4] shadow-[inset_0_0_0_1px_var(--color-green)]">
        DEMO — simulated login. A real integration would use the festival's own sign-in.
      </p>

      <div className="mt-auto">
        <Kicker>Pick a demo profile</Kicker>
        <Display as="h1" className="mt-[2cqh] text-[17cqw] leading-[.95]">
          Who's <span className="text-green">raving?</span>
        </Display>
        <p className="sub mt-[3cqh]">No GPS on a photo? It only counts on nights your ticket was scanned.</p>
      </div>

      <div className="mt-[5cqh] flex min-h-[30cqw] flex-col justify-end gap-[2cqh]">
        {state.status === 'loading' && (
          <div role="status" className="flex flex-col gap-[2cqh] text-[3.6cqw] text-mute">
            Loading profiles…
            <Progress value={null} />
          </div>
        )}
        {state.status === 'error' && (
          <>
            <p role="alert" className="sub">{state.message}</p>
            <Button className="w-full" onClick={onRetry}>Try again</Button>
          </>
        )}
        {state.status === 'ready' && state.accounts.map((account) => (
          <Button key={account.id} variant="glass" className="w-full truncate" onClick={() => onSelect(account)}>
            {accountLabel(account)}
          </Button>
        ))}
      </div>
      <button type="button" className="linkbtn mx-auto mt-[2cqh]" onClick={onBack}>Back, stay a guest</button>
    </section>
  );
}
