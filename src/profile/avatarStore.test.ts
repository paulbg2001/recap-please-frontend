import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { avatarProblem, loadAvatar, removeAvatar, saveAvatar } from './avatarStore';

/** Just enough IndexedDB: one store, whose transactions complete a moment after their request. */
function fakeIndexedDB() {
  const rows = new Map<string, Blob>();
  const later = (target: Record<string, unknown>, event: string) => queueMicrotask(() => (target[event] as () => void)?.());
  const store = {
    get: (key: string) => ({ result: rows.get(key) }),
    put: (value: Blob, key: string) => { rows.set(key, value); return { result: key }; },
    delete: (key: string) => { rows.delete(key); return { result: undefined }; },
  };
  const db = {
    createObjectStore: vi.fn(),
    close: vi.fn(),
    transaction: () => {
      const transaction = { objectStore: () => store };
      later(transaction, 'oncomplete');
      return transaction;
    },
  };
  return {
    open: () => {
      const request = { result: db };
      queueMicrotask(() => { later(request, 'onupgradeneeded'); later(request, 'onsuccess'); });
      return request;
    },
  };
}

beforeEach(() => vi.stubGlobal('indexedDB', fakeIndexedDB()));
afterEach(() => vi.unstubAllGlobals());

describe('the profile photo', () => {
  const photo = (text: string) => new Blob([text], { type: 'image/jpeg' });

  it('is kept per profile, and can be changed and removed', async () => {
    expect(await loadAvatar('account:demo-alex')).toBeNull();
    await saveAvatar('account:demo-alex', photo('alex'));
    await saveAvatar('guest:1', photo('guest'));
    await saveAvatar('account:demo-alex', photo('alex again'));
    expect(await (await loadAvatar('account:demo-alex'))?.text()).toBe('alex again');

    await removeAvatar('account:demo-alex');
    expect(await loadAvatar('account:demo-alex')).toBeNull();
    expect(await (await loadAvatar('guest:1'))?.text()).toBe('guest');
  });

  it('fails out loud when the browser has no storage', async () => {
    vi.stubGlobal('indexedDB', undefined);
    await expect(saveAvatar('guest:1', photo('x'))).rejects.toThrow();
  });

  it('must be a normal photo of a normal size', () => {
    expect(avatarProblem({ type: 'image/jpeg', size: 4_000_000 })).toBeNull();
    for (const type of ['image/svg+xml', 'application/pdf', 'video/mp4', '']) {
      expect(avatarProblem({ type, size: 10 })).toContain('JPG, PNG or WebP');
    }
    expect(avatarProblem({ type: 'image/png', size: 16 * 1024 * 1024 })).toContain('too big');
  });
});
