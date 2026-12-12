import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { createRecap, getLineup, getReach, login } from './api';
import { clearSession, getSession, setSession } from './session';
import type { Session } from './types';

const alex: Session = { token: 'alex-token', role: 'FAN', account: { id: 'demo-alex', name: 'Alex', ticket: 'GA', nights: [1, 2, 3] } };
const organizer: Session = { token: 'organizer-token', role: 'ORGANIZER', account: null };
const guest = (n: number): Session => ({ token: `guest-${n}`, role: 'FAN', account: null });

/** A backend that knows some tokens; it records every call as "METHOD path token". */
function backend(valid: string[]) {
  const calls: string[] = [];
  let guests = 0;
  vi.stubGlobal('fetch', vi.fn((url: string, init: RequestInit) => {
    const path = new URL(url).pathname;
    const token = (init.headers as Record<string, string>).Authorization?.replace('Bearer ', '') ?? '-';
    calls.push(`${init.method} ${path} ${token}`);
    const answer = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }));
    if (path === '/api/auth/guest') return answer(guest(++guests));
    if (path === '/api/auth/login') return answer(alex);
    return token.startsWith('guest-') || valid.includes(token) ? answer([]) : answer({ error: 'Log in first' }, 401);
  }));
  return calls;
}

beforeEach(() => { clearSession('FAN'); clearSession('ORGANIZER'); });
afterEach(() => vi.unstubAllGlobals());

describe('the token of each request', () => {
  it('is the one from the login, which goes without any', async () => {
    setSession(guest(7));
    const calls = backend(['alex-token']);
    expect(await login('alex', 'demo')).toEqual(alex);
    await createRecap({ photos: [], choices: {}, shareStats: true });
    expect(calls).toEqual(['POST /api/auth/login -', 'POST /api/recaps alex-token']);
  });

  it('is a guest token, asked for once, when nobody logged in', async () => {
    const calls = backend([]);
    await Promise.all([getLineup(), getLineup()]);
    expect(calls).toEqual(['POST /api/auth/guest -', 'GET /api/lineup guest-1', 'GET /api/lineup guest-1']);
    expect(getSession('FAN')).toEqual(guest(1));
  });

  it('is replaced when a guest has an old one', async () => {
    setSession({ ...guest(0), token: 'expired' });
    const calls = backend([]);
    await getLineup();
    expect(calls).toEqual(['GET /api/lineup expired', 'POST /api/auth/guest -', 'GET /api/lineup guest-1']);
  });

  it('never turns an account into a guest behind its back', async () => {
    setSession(alex);
    const calls = backend([]);
    await expect(getLineup()).rejects.toMatchObject({ status: 401 });
    expect(calls).toEqual(['GET /api/lineup alex-token']);
  });

  it('is the organizer\'s on admin routes, and only there', async () => {
    const calls = backend(['organizer-token', 'alex-token']);
    setSession(alex);
    await expect(getReach()).rejects.toMatchObject({ status: 401 });
    setSession(organizer);
    await getReach();
    await getLineup();
    expect(calls).toEqual(['GET /api/admin/stats/reach -', 'GET /api/admin/stats/reach organizer-token', 'GET /api/lineup alex-token']);
  });
});
