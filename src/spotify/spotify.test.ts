import { describe, expect, it } from 'vitest';
import { mockRecap } from '../mockRecap';
import type { Recap } from '../types';
import { formatHours } from './hours';
import { challengeFor, createVerifier } from './pkce';
import { artistsByMinutes, openInSpotifyUrl, playlistDescription, playlistName } from './plan';

describe('pkce', () => {
  it('matches the RFC 7636 example', async () => {
    expect(await challengeFor('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
  });

  it('creates verifiers in the allowed alphabet and length', () => {
    const v = createVerifier();
    expect(v).toMatch(/^[A-Za-z0-9\-._~]{64}$/);
    expect(createVerifier()).not.toBe(v);
  });
});

describe('plan', () => {
  const slot = (id: number, artist: string, spotifyArtistId: string | null = null) =>
    ({ id, artist, stage: 'Main Stage', startsAt: '2026-07-08T23:00:00', endsAt: '2026-07-09T00:30:00', spotifyArtistId });
  const recap = (concerts: { slot: ReturnType<typeof slot>; minutes: number }[]): Recap => ({
    ...mockRecap,
    concerts: concerts.map((c) => ({ ...c, photos: 1, firstPhotoAt: c.slot.startsAt, lastPhotoAt: c.slot.endsAt })),
  });

  it('lists each artist once, most minutes first, adding up both nights', () => {
    const r = recap([
      { slot: slot(1, 'Tyla'), minutes: 50 },
      { slot: slot(2, 'Playboi Carti'), minutes: 60 },
      { slot: slot(3, 'Playboi Carti', 'abc'), minutes: 40 },
    ]);
    expect(artistsByMinutes(r)).toEqual([
      { name: 'Playboi Carti', spotifyArtistId: 'abc', minutes: 100 },
      { name: 'Tyla', spotifyArtistId: null, minutes: 50 },
    ]);
  });

  it('names and describes the playlist', () => {
    expect(playlistName(mockRecap)).toBe('Beach, Please! 2026 — Replay');
    expect(playlistDescription(mockRecap)).toBe(`Made with Recap, Please! · ${mockRecap.concerts.length} sets, 31h at the stage`);
  });

  it('links the fallback to the artist, or to a search', () => {
    expect(openInSpotifyUrl({ name: 'JELEEL!', spotifyArtistId: null, minutes: 1 })).toBe('https://open.spotify.com/search/JELEEL!');
    expect(openInSpotifyUrl({ name: 'Tyla', spotifyArtistId: 'x1', minutes: 1 })).toBe('https://open.spotify.com/artist/x1');
  });

  it('formats hours like a fan says them', () => {
    expect(formatHours(1860)).toBe('31h');
    expect(formatHours(90)).toBe('1.5h');
  });
});
