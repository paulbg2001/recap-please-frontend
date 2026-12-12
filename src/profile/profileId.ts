// Whose history and photo these are: a demo account (N6), or this device's anonymous guest.
import type { DemoAccount } from '../types';
import { read, write } from './localStore';

const GUEST_KEY = 'profile:guest-id';

/** Random, made once per device. Not randomUUID: it is missing on http://, where we test on phones. */
function guestId(): string {
  const saved = read(GUEST_KEY);
  if (saved) return saved;
  const id = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join('');
  write(GUEST_KEY, id);
  return id;
}

export function profileId(account: DemoAccount | null): string {
  return account ? `account:${account.id}` : `guest:${guestId()}`;
}
