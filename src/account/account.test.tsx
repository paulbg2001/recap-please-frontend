import type { ReactElement, ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRecap } from '../api';
import { Home } from '../home/Home';
import { TopNav } from '../nav/TopNav';
import { PointsSoon } from '../points/PointsSoon';
import { Intro } from '../story/screens/Intro';
import type { DemoAccount, PhotoPoint } from '../types';
import { accountLabel, findLogin, loadAccounts, recapRequest, type AccountsState } from './accounts';
import { LoginView } from './LoginView';

const alex: DemoAccount = { id: 'demo-alex', name: 'Alex', ticket: 'GA', nights: [1, 2, 3] };
const maria: DemoAccount = { id: 'demo-maria', name: 'Maria', ticket: 'VIP', nights: [1, 2, 3, 4, 5] };
const photos: PhotoPoint[] = [{ id: 'p1', takenAt: '2026-07-08T21:00:00' }];

type AnyElement = ReactElement<{ children?: ReactNode; onClick?: () => void }>;

/** Every <button> of a tree of components without hooks: enough to press them without a DOM. */
function buttons(node: ReactNode): AnyElement[] {
  if (Array.isArray(node)) return node.flatMap(buttons);
  if (!node || typeof node !== 'object' || !('props' in node)) return [];
  const element = node as AnyElement;
  if (typeof element.type === 'function') return buttons((element.type as (props: unknown) => ReactNode)(element.props));
  return element.type === 'button' ? [element] : buttons(element.props.children);
}

function labels(node: ReactNode): string[] {
  return buttons(node).map((b) => [b.props.children].flat().join(''));
}

function press(node: ReactNode, label: string) {
  const found = buttons(node)[labels(node).indexOf(label)];
  if (!found) throw new Error(`No button "${label}"`);
  found.props.onClick?.();
}

const json = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }));
afterEach(() => vi.unstubAllGlobals());

describe('loadAccounts', () => {
  it('goes from loading to the profiles of the backend', async () => {
    const fetched = vi.fn((_url: string) => json([alex, maria]));
    vi.stubGlobal('fetch', fetched);
    const states: AccountsState[] = [];
    await loadAccounts((s) => states.push(s));
    expect(fetched.mock.calls[0][0]).toMatch(/\/api\/demo\/accounts$/);
    expect(states).toEqual([{ status: 'loading' }, { status: 'ready', accounts: [alex, maria] }]);
  });

  it('shows an error, then works on retry', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockRejectedValueOnce(new TypeError('offline'))
      .mockImplementationOnce(() => json({ error: 'Something went wrong' }, 500))
      .mockImplementationOnce(() => json([]))
      .mockImplementationOnce(() => json([alex])));
    const last = async () => {
      const states: AccountsState[] = [];
      await loadAccounts((s) => states.push(s));
      return states.at(-1);
    };
    expect(await last()).toEqual({ status: 'error', message: "Can't reach the demo profiles right now." });
    expect((await last())?.status).toBe('error');
    expect((await last())?.status).toBe('error');
    expect(await last()).toEqual({ status: 'ready', accounts: [alex] });
  });
});

describe('findLogin', () => {
  it('accepts only the demo users, with the demo password', () => {
    expect(findLogin([alex, maria], ' Maria ', 'demo')).toBe(maria);
    expect(findLogin([alex, maria], 'alex', 'wrong')).toBeNull();
    expect(findLogin([alex, maria], 'nobody', 'demo')).toBeNull();
    expect(findLogin([], 'alex', 'demo')).toBeNull();
  });
});

describe('LoginView', () => {
  const view = (state: AccountsState, wrong = false) => {
    const on = { onUsername: vi.fn(), onPassword: vi.fn(), onSubmit: vi.fn(), onRetry: vi.fn(), onGuest: vi.fn() };
    return { element: <LoginView state={state} names={['Tyla']} username="" password="" wrong={wrong} {...on} />, ...on };
  };

  it.each<AccountsState>([{ status: 'loading' }, { status: 'error', message: 'Nope.' }, { status: 'ready', accounts: [alex] }])(
    'always says that the login is simulated, and lets guests in ($status)', (state) => {
      const { element, onGuest } = view(state);
      expect(renderToStaticMarkup(element).replaceAll('&#x27;', "'")).toContain(
        "DEMO — simulated login. A real integration would use the festival's own sign-in.");
      press(element, 'Continue as guest');
      expect(onGuest).toHaveBeenCalledOnce();
    });

  it('can log in only once the demo users are loaded; an error offers a retry', () => {
    const disabled = (state: AccountsState) => /<button[^>]*disabled=""[^>]*>Log in</.test(renderToStaticMarkup(view(state).element));
    expect(disabled({ status: 'loading' })).toBe(true);
    expect(disabled({ status: 'error', message: 'Nope.' })).toBe(true);
    expect(disabled({ status: 'ready', accounts: [alex] })).toBe(false);
    const { element, onRetry } = view({ status: 'error', message: 'Nope.' });
    press(element, 'Try again');
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('names the demo users, or says that the last try was wrong', () => {
    expect(renderToStaticMarkup(view({ status: 'ready', accounts: [alex, maria] }).element)).toContain('alex, maria');
    expect(renderToStaticMarkup(view({ status: 'ready', accounts: [alex] }, true).element)).toContain('Not a demo user.');
  });
});

describe('Home', () => {
  const home = (account: DemoAccount | null) => {
    const on = { onRecap: vi.fn(), onPoints: vi.fn(), onLeave: vi.fn() };
    return { element: <Home account={account} names={['Tyla']} {...on} />, ...on };
  };

  it('opens both sections', () => {
    const { element, onRecap, onPoints } = home(null);
    const [recap, points] = buttons(element);
    recap.props.onClick?.();
    expect(onRecap).toHaveBeenCalledOnce();
    expect(onPoints).not.toHaveBeenCalled();
    points.props.onClick?.();
    expect(onPoints).toHaveBeenCalledOnce();
  });

  it('logs out a profile and offers the login to guests', () => {
    const { element, onLeave } = home(alex);
    expect(renderToStaticMarkup(element)).toContain('Alex — GA, 3 nights');
    press(element, 'Log out');
    expect(onLeave).toHaveBeenCalledOnce();
    expect(labels(home(null).element)).toContain('Log in instead');
  });
});

describe('Intro', () => {
  it('keeps upload and demo', () => {
    const on = { onPick: vi.fn(), onDemo: vi.fn() };
    const intro = <Intro artists={['Tyla']} shareStats onShareStatsChange={() => {}} {...on} />;
    press(intro, 'Drop your photos');
    press(intro, 'No photos handy? Try the demo');
    expect(on.onPick).toHaveBeenCalledOnce();
    expect(on.onDemo).toHaveBeenCalledOnce();
  });
});

describe('TopNav', () => {
  it('opens each section and marks the active one', () => {
    const onOpen = vi.fn();
    const nav = <TopNav active="points" accountName="Alex" onOpen={onOpen} />;
    for (const button of buttons(nav)) button.props.onClick?.();
    expect(onOpen.mock.calls.flat()).toEqual(['home', 'recap', 'points']);
    expect(renderToStaticMarkup(nav).match(/aria-current="page">[^<]*/g)).toEqual(['aria-current="page">Points &amp; prizes']);
  });
});

describe('PointsSoon', () => {
  it('is only a placeholder with a way back', () => {
    const onBack = vi.fn();
    const points = <PointsSoon onBack={onBack} />;
    expect(renderToStaticMarkup(points)).toContain('Coming soon');
    expect(renderToStaticMarkup(points).replaceAll('&#x27;', "'")).not.toMatch(/>[^<]*\d/);   // no made-up totals
    press(points, 'Back home');
    expect(onBack).toHaveBeenCalledOnce();
  });
});

describe('recap request', () => {
  it('carries accountId only when a profile was picked', async () => {
    const fetched = vi.fn((_url: string, _init: RequestInit) => json({ id: 'abc' }));
    vi.stubGlobal('fetch', fetched);
    await createRecap(recapRequest(photos, { p1: 3 }, false, alex));
    await createRecap(recapRequest(photos, {}, true, null));
    const bodies = fetched.mock.calls.map(([, init]) => JSON.parse(init.body as string));
    expect(bodies).toEqual([
      { photos, choices: { p1: 3 }, shareStats: false, accountId: 'demo-alex' },
      { photos, choices: {}, shareStats: true },
    ]);
  });

  it('labels one night in the singular', () => {
    expect(accountLabel(alex)).toBe('Alex — GA, 3 nights');
    expect(accountLabel({ ...alex, nights: [2] })).toBe('Alex — GA, 1 night');
  });
});
