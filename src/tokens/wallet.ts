// The anonymous token wallet (M5): its id and the check-in polaroids live in this browser only.
import { read, write } from '../profile/localStore';

const ID_KEY = 'bp:wallet';
const SHOTS_KEY = 'bp:polaroids';
const ID_LENGTH = 12;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

export function newWalletId(): string {
  // Bytes past the last whole alphabet are dropped, so every character is as likely
  const limit = 256 - (256 % ALPHABET.length);
  let id = '';
  while (id.length < ID_LENGTH) {
    for (const byte of crypto.getRandomValues(new Uint8Array(ID_LENGTH))) {
      if (byte < limit && id.length < ID_LENGTH) id += ALPHABET[byte % ALPHABET.length];
    }
  }
  return id;
}

export function walletId(): string {
  const saved = read(ID_KEY);
  if (saved && /^[A-Za-z0-9]{12}$/.test(saved)) return saved;
  const id = newWalletId();
  write(ID_KEY, id);
  return id;
}

/** False in private modes that block storage: the tokens then last only until the tab closes. */
export function storageWorks(): boolean {
  try {
    localStorage.setItem('bp:test', '1');
    localStorage.removeItem('bp:test');
    return true;
  } catch {
    return false;
  }
}

export const shotKey = (placeId: number, at: string) => `${placeId}:${at}`;

/** Thumbnails by check-in (data: URLs). */
export function polaroids(): Record<string, string> {
  try {
    return JSON.parse(read(SHOTS_KEY) ?? '{}') as Record<string, string>;
  } catch {
    return {};
  }
}

export function savePolaroid(key: string, url: string): void {
  write(SHOTS_KEY, JSON.stringify({ ...polaroids(), [key]: url }));
}
