import type { ReactElement, ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRecap } from '../api';
import { PointsSoon } from '../points/PointsSoon';
import { Intro } from '../story/screens/Intro';
import type { DemoAccount, PhotoPoint } from '../types';
import { accountLabel, loadAccounts, recapRequest, type AccountsState } from './accounts';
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

describe('LoginView', () => {
  const view = (state: AccountsState, on = { onRetry: vi.fn(), onSelect: vi.fn(), onBack: vi.fn() }) =>
    ({ element: <LoginView state={state} {...on} />, ...on });

  it.each<AccountsState>([{ status: 'loading' }, { status: 'error', message: 'Nope.' }, { status: 'ready', accounts: [alex] }])(
    'always says that the login is simulated, and has a way back ($status)', (state) => {
      const { element, onBack } = view(state);
      expect(renderToStaticMarkup(element).replace('&#x27;', "'")).toContain(
        "DEMO — simulated login. A real integration would use the festival's own sign-in.");
      press(element, 'Back, stay a guest');
      expect(onBack).toHaveBeenCalledOnce();
    });

  it('offers no profile while loading or after an error, only a retry', () => {
    expect(labels(view({ status: 'loading' }).element)).toEqual(['Back, stay a guest']);
    const { element, onRetry, onSelect } = view({ status: 'error', message: 'Nope.' });
    expect(labels(element)).toEqual(['Try again', 'Back, stay a guest']);
    press(element, 'Try again');
    expect(onRetry).toHaveBeenCalledOnce();
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('selects the pressed profile', () => {
    const { element, onSelect } = view({ status: 'ready', accounts: [alex, maria] });
    press(element, 'Maria — VIP, 5 nights');
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(maria);
  });
});

describe('Intro', () => {
  const on = () => ({ onPick: vi.fn(), onDemo: vi.fn(), onLogin: vi.fn(), onLogout: vi.fn(), onPoints: vi.fn() });
  const intro = (accountName: string | null, handlers = on()) =>
    <Intro artists={['Tyla']} shareStats onShareStatsChange={() => {}} accountName={accountName} {...handlers} />;

  it('keeps upload and demo for guests, next to login and points', () => {
    const handlers = on();
    press(intro(null, handlers), 'Drop your photos');
    press(intro(null, handlers), 'No photos handy? Try the demo');
    press(intro(null, handlers), 'Continue with Beach, Please!');
    press(intro(null, handlers), 'Points & prizes');
    for (const name of ['onPick', 'onDemo', 'onLogin', 'onPoints'] as const) expect(handlers[name]).toHaveBeenCalledOnce();
    expect(labels(intro(null))).not.toContain('Log out');
  });

  it('shows the picked profile and logs out', () => {
    const handlers = on();
    expect(renderToStaticMarkup(intro('Alex'))).toContain('>Alex<');
    expect(labels(intro('Alex'))).not.toContain('Continue with Beach, Please!');
    press(intro('Alex', handlers), 'Log out');
    expect(handlers.onLogout).toHaveBeenCalledOnce();
  });
});

describe('PointsSoon', () => {
  it('is only a placeholder with a way back', () => {
    const onBack = vi.fn();
    expect(renderToStaticMarkup(<PointsSoon onBack={onBack} />)).not.toMatch(/>[^<]*\d/);
    press(<PointsSoon onBack={onBack} />, 'Back');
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
