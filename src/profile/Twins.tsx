// My Profile's festival twins: who said hi (say hi back, or not now), and the ones the fan is connected with.
import { useState } from 'react';
import { plural } from '../lib/format';
import type { TwinInbox } from '../types';
import { Button } from '../ui/Button';
import { Display } from '../ui/Display';
import { Kicker } from '../ui/Kicker';
import { contactLinks } from './handles';

type Props = {
  inbox: TwinInbox;
  /** The fan gave neither Instagram nor TikTok: a twin who says yes finds nothing. */
  noHandles: boolean;
  onAnswer: (id: number, accept: boolean) => Promise<void>;
};

export function Twins({ inbox, noHandles, onAnswer }: Props) {
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (!inbox.requests.length && !inbox.connections.length) return null;

  const answer = async (id: number, accept: boolean) => {
    setBusy(id);
    setError(null);
    try {
      await onAnswer(id, accept);
    } catch {
      setError("That didn't get through. Try again.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <section aria-label="Festival twins">
      <Kicker>Festival twins</Kicker>
      <div className="twin-list">
        {inbox.requests.map((r) => (
          <article key={r.id} className="profile-panel twin-row">
            <Display as="h3">{r.anonId} <span className="text-green">waved at you</span></Display>
            <p>
              {r.sharedSets ? `${plural(r.sharedSets, 'set')} in common. ` : ''}
              Say hi back and you both see each other's Instagram or TikTok.
            </p>
            <div className="twin-actions">
              <Button disabled={busy === r.id} onClick={() => void answer(r.id, true)}>Wave back</Button>
              <Button variant="glass" disabled={busy === r.id} onClick={() => void answer(r.id, false)}>Not now</Button>
            </div>
          </article>
        ))}
        {inbox.connections.map((c) => {
          const links = contactLinks(c.contact);
          return (
            <article key={c.anonId} className="profile-panel twin-row">
              <Display as="h3">{c.anonId} <span className="text-green">· connected</span></Display>
              {links.length ? (
                <div className="twin-links">
                  {links.map((l) => <a key={l.app} className={`twin-link ${l.app}`} href={l.url} target="_blank" rel="noreferrer">{l.label}</a>)}
                </div>
              ) : <p>They haven't added Instagram or TikTok yet.</p>}
            </article>
          );
        })}
      </div>
      {error && <p role="alert" className="profile-error mt-[3cqw]">{error}</p>}
      {noHandles && inbox.connections.length > 0 && <p className="mt-[3cqw]">Add your Instagram or TikTok above, so your twins can find you too.</p>}
    </section>
  );
}
