import type { DemoAccount } from '../types';
import { Button } from '../ui/Button';
import { Hero } from '../ui/Hero';
import { Tag } from '../ui/Tag';
import { accountLabel } from './accounts';
import { DemoBanner } from './DemoBanner';

type ProfileProps = { account: DemoAccount; names: string[]; onBack: () => void; onLogout: () => void };

export function Profile({ account, names, onBack, onLogout }: ProfileProps) {
  return (
    <Hero names={names} words={['Hey,', account.name]} top={<DemoBanner />} tag={<Tag>{accountLabel(account)}</Tag>}>
      <p className="sub">No GPS on a photo? It only counts on nights your ticket was scanned.</p>
      <Button onClick={onBack}>Back to recap</Button>
      <Button variant="glass" className="mt-[1.5cqh]" onClick={onLogout}>Log out</Button>
    </Hero>
  );
}
