import type { ReactElement, ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api';
import { Home } from '../home/Home';
import { TopNav } from '../nav/TopNav';
import { PointsSoon } from '../points/PointsSoon';
import { Intro } from '../story/screens/Intro';
import type { DemoAccount } from '../types';
import { accountLabel, loginError } from './accounts';
import { LoginView } from './LoginView';

const alex: DemoAccount = { id: 'demo-alex', name: 'Alex', ticket: 'GA', nights: [1, 2, 3] };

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


describe('LoginView', () => {
  const view = (props: { busy?: boolean; error?: string } = {}) => {
    const on = { onUsername: vi.fn(), onPassword: vi.fn(), onSubmit: vi.fn(), onGuest: vi.fn() };
    const element = (
      <LoginView names={['Tyla']} username="" password="" busy={props.busy ?? false} error={props.error ?? null} {...on} />
    );
    return { element, html: renderToStaticMarkup(element).replaceAll('&#x27;', "'"), ...on };
  };

  it('always says that the login is simulated, and lets guests in', () => {
    for (const { element, html, onGuest } of [view(), view({ busy: true }), view({ error: 'Nope.' })]) {
      expect(html).toContain("DEMO — simulated login. A real integration would use the festival's own sign-in.");
      press(element, 'Continue as guest');
      expect(onGuest).toHaveBeenCalledOnce();
    }
  });

  it('cannot be sent twice, and shows what went wrong', () => {
    expect(view().html).toMatch(/<button type="submit"(?![^>]*disabled="")[^>]*>Log in</);
    expect(view({ busy: true }).html).toMatch(/disabled=""[^>]*>Logging in…</);
    expect(view({ error: 'Wrong username or password.' }).html).toContain('role="alert" class="wrong">Wrong username');
  });

  it('explains failures in human words', () => {
    expect(loginError(new ApiError(401, 'Wrong username or password'))).toBe('Wrong username or password.');
    expect(loginError(new ApiError(0, 'NETWORK'))).toContain("Can't reach");
    expect(loginError(new ApiError(500, 'Something went wrong'))).toContain("Couldn't log in");
  });
});

describe('Home', () => {
  const home = (account: DemoAccount | null) => {
    const on = { onRecap: vi.fn(), onPoints: vi.fn(), onProfile: vi.fn(), onLeave: vi.fn() };
    return { element: <Home account={account} names={['Tyla']} {...on} />, ...on };
  };

  it('opens each section', () => {
    const { element, onRecap, onPoints, onProfile } = home(null);
    const [recap, points, profile] = buttons(element);
    recap.props.onClick?.();
    expect(onRecap).toHaveBeenCalledOnce();
    expect(onPoints).not.toHaveBeenCalled();
    points.props.onClick?.();
    expect(onPoints).toHaveBeenCalledOnce();
    expect(onProfile).not.toHaveBeenCalled();
    profile.props.onClick?.();
    expect(onProfile).toHaveBeenCalledOnce();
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
    press(intro, 'Drop your shots');
    press(intro, 'Nothing handy? Try the demo');
    expect(on.onPick).toHaveBeenCalledOnce();
    expect(on.onDemo).toHaveBeenCalledOnce();
  });
});

describe('TopNav', () => {
  it('opens each section and marks the active one', () => {
    const onOpen = vi.fn();
    const nav = <TopNav active="points" accountName="Alex" avatarUrl={null} onOpen={onOpen} />;
    for (const button of buttons(nav)) button.props.onClick?.();
    expect(onOpen.mock.calls.flat()).toEqual(['home', 'recap', 'points', 'profile']);
    expect(renderToStaticMarkup(nav).match(/aria-current="page">[^<]*/g)).toEqual(['aria-current="page">Points &amp; prizes']);
  });
});

describe('PointsSoon', () => {
  it('leads to the raffle and the stops, with a way back', () => {
    const onBack = vi.fn();
    const points = <PointsSoon onBack={onBack} />;
    expect(renderToStaticMarkup(points)).toContain('href="/tokens/raffle"');
    expect(renderToStaticMarkup(points).replaceAll('&#x27;', "'")).not.toMatch(/>[^<]*\d/);   // no made-up totals
    press(points, 'Back home');
    expect(onBack).toHaveBeenCalledOnce();
  });
});

describe('accountLabel', () => {
  it('counts the nights', () => {
    expect(accountLabel(alex)).toBe('Alex — GA, 3 nights');
    expect(accountLabel({ ...alex, nights: [2] })).toBe('Alex — GA, 1 night');
  });
});
