import { describe, expect, it } from 'vitest';
import { computeRecap } from '../compute';
import { DEMO_INPUT } from '../data/demo';
import { clipAt, SLICE_SECONDS } from '../export/supercut';
import { festivalTime, toItems, toThumbs } from '../prepare';
import { buildTracks } from '../tracks';
import type { Shot } from '../../types';
import { animalSvg } from './animalArt';
import { cardText, playlist, shortHours, storyText } from './text';

const data = computeRecap(DEMO_INPUT);
const shared = computeRecap({ ...DEMO_INPUT, items: [], aggregates: undefined, favourites: undefined });

describe('the tracklist', () => {
  it('has all 14 tracks for the demo, with the worlds of the brief', () => {
    expect(buildTracks(data).map((t) => t.world)).toEqual([1, 2, 9, 10, 3, 4, 11, 13, 14, 6, 7, 12, 0, 2]);
  });

  it('leaves out what a saved recap cannot tell', () => {
    expect(buildTracks(shared).map((t) => t.id)).toEqual(['hours', 'main', 'peak', 'home', 'pano', 'vote']);
  });

  it('only says "you said" when the app knows the favourite', () => {
    const title = (d: typeof data) => buildTracks(d).find((t) => t.id === 'main')?.title;
    expect(title(data)).toMatch(/^You said Playboi Carti/);
    expect(title({ ...data, mainCharacter: { ...data.mainCharacter!, favouriteFrom: 'schedule' } })).toMatch(/^The lineup said/);
  });
});

describe('texts', () => {
  it('writes hours the way a fan says them', () => {
    expect([shortHours(31), shortHours(.5), shortHours(1.4)]).toEqual(['31h', '30m', '1h']);
  });

  it('puts the confirmed song first and each artist once', () => {
    const rows = playlist(data, 'Sky', true);
    expect(rows.slice(0, 2).map((r) => r.title)).toEqual(['Sky — Playboi Carti', 'Ski Mask']);
    expect(new Set(rows.map((r) => r.artist)).size).toBe(rows.length);
    expect(playlist(data, null, false)[0].title).toBe('Playboi Carti');
  });

  it('never shares a part the recap does not have', () => {
    for (const text of [storyText(shared, { song: null }), cardText.numbers(shared), cardText.replay(shared), cardText.main(shared)]) {
      expect(text).not.toMatch(/undefined|null|NaN/);
    }
    expect(storyText(shared, { song: null })).not.toMatch(/festival ID|song/);
  });
});

describe('media', () => {
  it('reads a foreign phone on the festival clock, and leaves out clips with no time', () => {
    expect(festivalTime('2026-07-08T21:40:00', '+01:00')).toBe('2026-07-08T23:40:00');
    expect(festivalTime('2026-07-08T21:40:00', null)).toBe('2026-07-08T21:40:00');
    expect(toItems([{ id: 'p0', takenAt: null }, { id: 'p1', takenAt: '2026-07-08T21:40:00', durationSeconds: 9 }], []))
      .toEqual([{ id: 'p1', kind: 'photo', t: '2026-07-08T21:40:00', picked: true, durationSec: 9 }]);
  });

  it('never shows a sideways picture', () => {
    const shot: Shot = { id: 'p0', url: 'small', rotate: 90, time: '21:40', bigUrl: null };
    expect(toThumbs([shot], new Map(), {})[0].src).toBeNull();
    expect(toThumbs([shot], new Map([['p0', 'turned']]), {})[0].src).toBe('turned');
    expect(toThumbs([{ ...shot, bigUrl: 'big' }], new Map(), {})[0]).toMatchObject({ src: 'big', label: '21:40' });
  });

  it('cuts every two beats, in order, over and over', () => {
    expect(SLICE_SECONDS).toBeCloseTo(.857, 3);
    expect([0, .8, .9, 1.8, 2.6].map((t) => clipAt(t, 3))).toEqual([0, 0, 1, 2, 0]);
  });

  it('draws avatars that also work as image files, with ids of their own', () => {
    const svg = animalSvg('Lion', true);
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(svg).not.toContain('<animate');
    expect(animalSvg('Lion', true)).not.toBe(svg);
  });
});
