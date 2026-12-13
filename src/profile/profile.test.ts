import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearSession, setSession } from '../session';
import { computeRecap } from '../recap-v2/compute';
import { cardOf } from '../recap-v2/compute/festivalId';
import { DEMO_INPUT, DEMO_LINEUP, DEMO_STAGES } from '../recap-v2/data/demo';
import type { DemoAccount, FestivalCard, PersonaKey, PersonaStats, RecapSnapshot } from '../types';
import { SLIDES, withRarest } from '../story/slides';
import { fillCards } from './fillCards';
import { cardIn, hasRecap, loadHistory, onHistoryChange, recordCard, recordRecap, savedHistory, syncHistory } from './history';
import { profileId } from './profileId';
import { rarestCard, rarityLine, topRanked } from './rarity';
import { seasons, summarize } from './summary';
import { recapOf } from './testRecaps';

const alex: DemoAccount = { id: 'demo-alex', name: 'Alex', ticket: 'GA', nights: [1, 2, 3] };
const maria: DemoAccount = { ...alex, id: 'demo-maria', name: 'Maria' };

const first = recapOf('aaaaaaaa', '2026-07-11T10:00:00', 'NIGHT_OWL', [
  ['Yeat', '2026-07-08T22:00:00', 50], ['Tyla', '2026-07-09T00:00:00', 60],
]);
// The same festival again: Yeat's set is in both, longer here
const second = recapOf('bbbbbbbb', '2026-07-13T10:00:00', 'EXPLORER', [
  ['Yeat', '2026-07-08T22:00:00', 70], ['Yeat', '2026-07-10T21:00:00', 30],
]);
const nextYear = recapOf('cccccccc', '2027-07-12T10:00:00', 'NIGHT_OWL', [['Tyla', '2027-07-08T22:00:00', 45]]);

let disk: Map<string, string>;
beforeEach(() => {
  disk = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => disk.get(key) ?? null,
    setItem: (key: string, value: string) => void disk.set(key, value),
  });
});
afterEach(() => vi.unstubAllGlobals());

/** A profile of its own for each test: the in-memory copy outlives them. */
let n = 0;
const someone = () => `account:test-${++n}`;
const saved = (...recaps: (typeof first)[]) => {
  const profile = someone();
  recaps.forEach((r) => recordRecap(profile, r));
  return loadHistory(profile);
};

describe('profileId', () => {
  it('follows the account, and keeps one anonymous id for guests', () => {
    expect(profileId(alex)).toBe('account:demo-alex');
    expect(profileId(null)).toMatch(/^guest:[0-9a-f]{24}$/);
    expect(profileId(null)).toBe(profileId(null));
  });
});

describe('history', () => {
  it('keeps each profile apart', () => {
    recordRecap(profileId(alex), first);
    recordRecap(profileId(null), second);
    expect(loadHistory(profileId(alex)).map((r) => r.recapId)).toEqual(['aaaaaaaa']);
    expect(loadHistory(profileId(null)).map((r) => r.recapId)).toEqual(['bbbbbbbb']);
    expect(loadHistory(profileId(maria))).toEqual([]);
    expect(hasRecap(profileId(maria), 'aaaaaaaa')).toBe(false);
  });

  it('saves a recap once, with the date its card was earned, however often it is opened', () => {
    const profile = someone();
    for (const recap of [first, second, first, first]) recordRecap(profile, recap);
    expect(loadHistory(profile).map((r) => [r.recapId, r.earnedAt, r.year, r.persona.key])).toEqual([
      ['aaaaaaaa', '2026-07-11T10:00:00', 2026, 'NIGHT_OWL'], ['bbbbbbbb', '2026-07-13T10:00:00', 2026, 'EXPLORER'],
    ]);
  });

  it('is read back from the disk after a reload', async () => {
    const profile = someone();
    recordRecap(profile, first);
    vi.resetModules();   // a new page: nothing left in memory
    const reloaded = await import('./history');
    expect(reloaded.loadHistory(profile)).toHaveLength(1);
    reloaded.recordRecap(profile, first);
    expect(reloaded.loadHistory(profile)).toHaveLength(1);
  });

  it('saves nothing that was read from a photo', () => {
    recordRecap(someone(), first);
    const [text] = disk.values();
    expect(Object.keys(JSON.parse(text)[0]).sort()).toEqual(['card', 'concerts', 'earnedAt', 'festival', 'persona', 'recapId', 'year']);
    expect(Object.keys(JSON.parse(text)[0].concerts[0]).sort()).toEqual(['artist', 'minutes', 'stage', 'startsAt']);
    expect(text).not.toMatch(/07:31|41:09|photo|lat|lng/i);
  });

  it('starts over when what was saved is broken', () => {
    const profile = someone();
    for (const broken of ['{oops', '{"a":1}', '[null, {"recapId": 4}]']) {
      disk.set(`profile:history:${profile}`, broken);
      expect(loadHistory(profile)).toEqual([]);
    }
    recordRecap(profile, first);
    expect(loadHistory(profile)).toHaveLength(1);
  });
});

describe('a change of the history', () => {
  it('is announced at once, with the new card already there', () => {
    const profile = someone();
    const seen: string[][] = [];
    const stop = onHistoryChange(() => seen.push(loadHistory(profile).map((r) => r.recapId)));
    recordRecap(profile, first);
    recordRecap(profile, second);
    stop();
    recordRecap(profile, nextYear);
    expect(seen).toEqual([['aaaaaaaa'], ['aaaaaaaa', 'bbbbbbbb']]);
  });

  it('is the recap computed again: its card and sets change, without a second one', () => {
    const profile = someone();
    recordRecap(profile, first);
    const before = savedHistory(profile);
    recordRecap(profile, { ...second, id: first.id, createdAt: first.createdAt });
    expect(savedHistory(profile)).not.toBe(before);
    expect(loadHistory(profile).map((r) => [r.recapId, r.earnedAt, r.persona.key])).toEqual([['aaaaaaaa', first.createdAt, 'EXPLORER']]);
    expect(summarize(loadHistory(profile))).toMatchObject({ sets: 2, minutes: 100 });
  });
});

describe('syncHistory', () => {
  const asSaved = (recap: typeof first): RecapSnapshot => { const [only] = saved(recap); return only; };
  /** The backend's answer to GET /api/recaps/mine. during: what happens on the phone before it arrives. */
  const backend = (answer: unknown, { status = 200, during = () => {} } = {}) => {
    const fetched = vi.fn((_url: string, _init: RequestInit) => {
      during();
      return Promise.resolve(new Response(JSON.stringify(answer), { status }));
    });
    vi.stubGlobal('fetch', fetched);
    return fetched;
  };
  const ids = (profile: string) => loadHistory(profile).map((r) => r.recapId);
  const always = () => true;
  beforeEach(() => setSession({ token: 'alex-token', role: 'FAN', account: alex }));
  afterEach(() => clearSession('FAN'));

  it('brings the recaps made on another device, with the token of the account, and sends nothing', async () => {
    const profile = someone();
    const fetched = backend([asSaved(second), asSaved(first)]);
    await syncHistory(profile, always);
    expect(loadHistory(profile)).toEqual([asSaved(first), asSaved(second)]);
    const [url, init] = fetched.mock.calls[0];
    expect(new URL(url).pathname).toBe('/api/recaps/mine');
    expect(init).toMatchObject({ method: 'GET', headers: { Authorization: 'Bearer alex-token' }, body: undefined });
  });

  it('takes the version of the backend, once, and keeps what only this device has', async () => {
    const profile = someone();
    recordRecap(profile, first);
    recordRecap(profile, nextYear);
    backend([{ ...asSaved(first), persona: second.persona }, asSaved(second)]);
    await syncHistory(profile, always);
    await syncHistory(profile, always);
    expect(ids(profile)).toEqual(['aaaaaaaa', 'bbbbbbbb', 'cccccccc']);
    expect(loadHistory(profile)[0].persona.key).toBe('EXPLORER');
  });

  it('never undoes a save that ended while the list was on its way', async () => {
    const profile = someone();
    recordRecap(profile, first);
    backend([asSaved(first)], { during: () => {
      recordRecap(profile, { ...first, persona: second.persona });
      recordRecap(profile, second);
    } });
    await syncHistory(profile, always);
    expect(loadHistory(profile).map((r) => [r.recapId, r.persona.key])).toEqual([['aaaaaaaa', 'EXPLORER'], ['bbbbbbbb', 'EXPLORER']]);
  });

  it('keeps nothing once the fan has left', async () => {
    const profile = someone();
    backend([asSaved(first)]);
    await syncHistory(profile, () => false);
    expect(loadHistory(profile)).toEqual([]);
  });

  it('says when it failed, and the saved cards stay', async () => {
    const profile = someone();
    recordRecap(profile, first);
    backend({ error: 'Log in first' }, { status: 401 });
    await expect(syncHistory(profile, always)).rejects.toMatchObject({ status: 401 });
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('offline')));
    await expect(syncHistory(profile, always)).rejects.toMatchObject({ code: 'NETWORK' });
    expect(ids(profile)).toEqual(['aaaaaaaa']);
  });
});

describe('the festival ID of a recap', () => {
  const story = computeRecap(DEMO_INPUT);
  const shown = (reroll = 0): FestivalCard => cardOf(story.festivalId!, reroll, story.rawStats);
  /** Keeps the cards it gets, like the real one. gate: what a PUT waits for. */
  const backend = (gate: () => Promise<unknown> = () => Promise.resolve()) => {
    const server = { cards: {} as Record<string, FestivalCard>, recaps: [] as RecapSnapshot[], puts: [] as string[] };
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      const path = new URL(url).pathname;
      const id = /recaps\/(\w+)\/card/.exec(path)?.[1];
      if (id) {
        const card = JSON.parse(init.body as string) as FestivalCard;
        server.puts.push(card.name);
        await gate();
        server.cards[id] = card;
        return new Response(null, { status: 204 });
      }
      if (path === '/api/recaps/mine') return new Response(JSON.stringify(server.recaps.map((r) => ({ ...r, card: server.cards[r.recapId] ?? null }))));
      if (path === '/api/stages') return new Response(JSON.stringify(DEMO_STAGES));
      if (path === '/api/lineup') return new Response(JSON.stringify(DEMO_LINEUP));
      if (path === `/api/recaps/${DEMO_INPUT.recap.id}`) return new Response(JSON.stringify(DEMO_INPUT.recap));
      return new Response('{"error":"Recap not found"}', { status: 404 });
    });
    return server;
  };
  const unsent = (profile: string) => loadHistory(profile).filter((r) => r.unsent).length;
  const me = 'account:demo-alex';
  beforeEach(() => {
    setSession({ token: 'alex-token', role: 'FAN', account: alex });
    disk.set(`profile:history:${me}`, '[]');
  });
  afterEach(() => clearSession('FAN'));

  it('is in the profile at once, and on the account after', async () => {
    const server = backend();
    recordRecap(me, first);
    recordCard(me, first.id, shown());
    expect(cardIn(me, first.id)).toEqual(shown());
    await vi.waitFor(() => expect(unsent(me)).toBe(0));
    expect(server.cards[first.id]).toEqual(shown());
  });

  it('follows every reroll: the last one stays, also when the first is still being saved', async () => {
    let open = () => {};
    const gate = new Promise<void>((resolve) => { open = resolve; });
    const server = backend(() => gate);
    recordRecap(me, first);
    for (const reroll of [0, 1, 2]) recordCard(me, first.id, shown(reroll));
    expect(cardIn(me, first.id)?.name).toBe(shown(2).name);
    open();
    await vi.waitFor(() => expect(unsent(me)).toBe(0));
    expect(server.puts).toEqual([shown(0).name, shown(2).name]);
    expect(server.cards[first.id].nickname).toBe(2);
    expect(loadHistory(me)).toHaveLength(1);
  });

  it('stays when the recap is computed again, and is not sent twice', async () => {
    const server = backend();
    recordRecap(me, first);
    recordCard(me, first.id, shown());
    await vi.waitFor(() => expect(unsent(me)).toBe(0));
    recordRecap(me, { ...first, concerts: second.concerts });
    recordCard(me, first.id, shown());
    expect(loadHistory(me)[0]).toMatchObject({ card: { name: shown().name }, concerts: [{ artist: 'Yeat', minutes: 70 }, { minutes: 30 }] });
    expect(server.puts).toHaveLength(1);
  });

  it('comes with the account to another phone, but never over one not sent yet', async () => {
    const server = backend();
    const [{ ...bare }] = saved(first);
    server.recaps = [bare];
    server.cards[first.id] = shown(1);
    await syncHistory(me, () => true);
    expect(cardIn(me, first.id)).toEqual(shown(1));

    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('offline')));
    recordCard(me, first.id, shown(3));
    await new Promise((resolve) => { setTimeout(resolve); });
    expect(unsent(me)).toBe(1);
    const back = backend();
    back.recaps = [bare];
    back.cards[first.id] = shown(1);
    await syncHistory(me, () => true);
    expect(cardIn(me, first.id)).toEqual(shown(3));
  });

  it('is never sent as somebody else', async () => {
    const server = backend();
    recordRecap(me, first);
    setSession({ token: 'maria-token', role: 'FAN', account: maria });
    recordCard(me, first.id, shown());
    await new Promise((resolve) => { setTimeout(resolve); });
    expect(server.puts).toEqual([]);
    expect(unsent(me)).toBe(1);
  });

  it('looks the same on a phone without the clips', () => {
    const { raw, nickname } = shown(2);
    const elsewhere = computeRecap({ ...DEMO_INPUT, items: [], savedStats: raw! });
    expect(cardOf(elsewhere.festivalId!, nickname, elsewhere.rawStats)).toEqual(shown(2));
  });

  it('is made for an older recap, as the story opens it; a lost recap stays without', async () => {
    backend();
    recordRecap(me, DEMO_INPUT.recap);
    recordRecap(me, first);
    await fillCards(me, () => true);
    const opened = computeRecap({ recap: DEMO_INPUT.recap, items: [], stages: DEMO_STAGES, lineup: DEMO_LINEUP });
    expect(cardIn(me, DEMO_INPUT.recap.id)).toEqual(cardOf(opened.festivalId!, 0, opened.rawStats));
    expect(cardIn(me, first.id)).toBeNull();
  });

  it('is the rarest by its rank, once every card has one', () => {
    const ranked = (id: string, earnedAt: string, topPercent: number | null): RecapSnapshot => ({
      ...saved(first)[0], recapId: id, earnedAt, card: { ...shown(), rank: topPercent === null ? null : { tier: 'Gold', topPercent } },
    });
    const [a, b, c] = [ranked('a', '2026-07-11', 20), ranked('b', '2026-07-12', 5), ranked('c', '2026-07-13', 5)];
    expect(topRanked([a, b, c])?.recapId).toBe('c');
    expect(topRanked([a, b])?.recapId).toBe('b');
    expect(topRanked([a, ranked('d', '2026-07-14', null)])).toBeNull();
    expect(topRanked([])).toBeNull();
  });
});

describe('summary', () => {
  it('finds the top artist by minutes, counting a set in two recaps once', () => {
    expect(summarize(saved(first, second))).toEqual({
      topArtist: { artist: 'Yeat', minutes: 100 }, sets: 3, minutes: 160, nights: 2, festivals: 1,
    });
  });

  it('groups by year, newest first, and only years with a recap', () => {
    const years = seasons(saved(second, nextYear, first));
    expect(years.map((y) => [y.year, y.summary.topArtist, y.cards.map((c) => c.recapId)])).toEqual([
      [2027, { artist: 'Tyla', minutes: 45 }, ['cccccccc']],
      [2026, { artist: 'Yeat', minutes: 100 }, ['bbbbbbbb', 'aaaaaaaa']],
    ]);
    expect(summarize(saved(first, second, nextYear))).toMatchObject({ topArtist: { artist: 'Tyla', minutes: 105 }, festivals: 2 });
  });

  it('is empty without history', () => {
    expect(summarize([])).toEqual({ topArtist: null, sets: 0, minutes: 0, nights: 0, festivals: 0 });
    expect(seasons([])).toEqual([]);
  });
});

describe('rarestCard', () => {
  const stats = (percents: Partial<Record<PersonaKey, number>>): PersonaStats => ({
    personas: (['NIGHT_OWL', 'STAGE_HOPPER', 'STAGE_LOYALIST', 'FRONT_ROW', 'EXPLORER'] as const)
      .map((key) => ({ key, percent: percents[key] ?? null })),
  });
  const pick = (history: ReturnType<typeof saved>, given: PersonaStats | null) => {
    const rarest = rarestCard(history, given);
    return rarest && [rarest.card.recapId, rarest.percent];
  };

  it('is the one the fewest recaps have, among the cards the fan holds', () => {
    const history = saved(first, second);
    expect(pick(history, stats({ NIGHT_OWL: 12, EXPLORER: 40, FRONT_ROW: 3 }))).toEqual(['aaaaaaaa', 12]);
    expect(pick(history, stats({ NIGHT_OWL: 40, EXPLORER: 12 }))).toEqual(['bbbbbbbb', 12]);
  });

  it('is the newest of the same persona, or of a tie', () => {
    expect(pick(saved(first, nextYear), stats({ NIGHT_OWL: 20 }))).toEqual(['cccccccc', 20]);
    expect(pick(saved(first, second), stats({ NIGHT_OWL: 20, EXPLORER: 20 }))).toEqual(['bbbbbbbb', 20]);
  });

  it('is unknown below the anonymity threshold, without numbers or without cards', () => {
    expect(pick(saved(first, second), { personas: null })).toBeNull();
    expect(pick(saved(first, second), null)).toBeNull();
    expect(pick([], stats({ NIGHT_OWL: 20 }))).toBeNull();
  });

  it('ranks one hidden persona as the rarest, but never guesses between two', () => {
    expect(pick(saved(first, second), stats({ NIGHT_OWL: 90 }))).toEqual(['bbbbbbbb', null]);
    expect(pick(saved(first, second), stats({ FRONT_ROW: 90 }))).toBeNull();
  });

  it('never shows a made-up number', () => {
    expect([null, 0, 12].map(rarityLine)).toEqual([
      'Fewer than 10 recaps have it.', 'Under 1% of recaps have it.', '12% of recaps have it.',
    ]);
  });

  it('adds one slide right after Persona, and leaves the story alone when unknown', () => {
    expect(withRarest(SLIDES, null)).toBe(SLIDES);
    const slides = withRarest(SLIDES, rarestCard(saved(first), stats({ NIGHT_OWL: 20 })));
    const keys = slides.map((s) => s.key);
    expect(keys[keys.indexOf('persona') + 1]).toBe('rarest');
    expect(slides.filter((s) => s.key !== 'rarest')).toEqual(SLIDES);
  });
});
