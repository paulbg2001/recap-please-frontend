// "Save to Spotify" (C2): login with PKCE, then the playlist, straight from the browser. Our backend never sees the
// token; it lives in memory only, for the minute between the callback and the playlist.
import type { Recap } from '../types';
import { challengeFor, createVerifier } from './pkce';
import { artistsByMinutes, MAX_TRACKS, playlistDescription, playlistName, TRACKS_PER_ARTIST } from './plan';

const CLIENT_ID = import.meta.env.VITE_SPOTIFY_CLIENT_ID ?? '';
const SCOPES = 'playlist-modify-private playlist-modify-public';
const API = 'https://api.spotify.com/v1';
export const CALLBACK_PATH = '/spotify/callback';

// sessionStorage: survives the trip to Spotify and back, gone when the tab closes
const VERIFIER_KEY = 'spotify:verifier';
const STATE_KEY = 'spotify:state';
const RECAP_KEY = 'spotify:recap';
const playlistKey = (recapId: string) => `spotify:playlist:${recapId}`;

export type SaveResult =
  | { kind: 'saved'; url: string }
  /** The page is leaving for Spotify's login. */
  | { kind: 'redirecting' }
  | { kind: 'fallback'; reason: 'not-configured' | 'denied' | 'failed' };

const redirectUri = () => `${location.origin}${CALLBACK_PATH}`;

function session(key: string): string | null {
  try { return sessionStorage.getItem(key); } catch { return null; }
}

function remember(key: string, value: string | null): void {
  try {
    if (value == null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, value);
  } catch {
    // private mode: the round trip just won't resume
  }
}

export function isSpotifyConfigured(): boolean {
  return CLIENT_ID !== '';
}

/** The playlist already made for this recap, in this tab: a second tap opens it instead of making another. */
export function savedPlaylistUrl(recapId: string): string | null {
  return session(playlistKey(recapId));
}

const fallbackKey = (recapId: string) => `spotify:fallback:${recapId}`;

/** The login or the playlist failed once for this recap: the button shows the per-artist links instead. */
export function usedFallback(recapId: string): boolean {
  return session(fallbackKey(recapId)) != null;
}

export function rememberFallback(recapId: string): void {
  remember(fallbackKey(recapId), '1');
}

/** Step 1, on the button: off to Spotify's login. The recap id waits in sessionStorage for the callback. */
export async function saveToSpotify(recap: Recap): Promise<SaveResult> {
  const saved = savedPlaylistUrl(recap.id);
  if (saved) return { kind: 'saved', url: saved };
  if (!isSpotifyConfigured()) return { kind: 'fallback', reason: 'not-configured' };

  const verifier = createVerifier();
  const state = createVerifier(16);
  remember(VERIFIER_KEY, verifier);
  remember(STATE_KEY, state);
  remember(RECAP_KEY, recap.id);
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: 'code',
    redirect_uri: redirectUri(),
    scope: SCOPES,
    code_challenge_method: 'S256',
    code_challenge: await challengeFor(verifier),
    state,
  });
  location.assign(`https://accounts.spotify.com/authorize?${params}`);
  return { kind: 'redirecting' };
}

/** The recap id the fan was on when leaving for Spotify, read on /spotify/callback. */
export function pendingRecapId(): string | null {
  return session(RECAP_KEY);
}

/** Step 2, on /spotify/callback: code → token → playlist. Never throws: any failure is a fallback. */
export async function finishSpotifyLogin(recap: Recap): Promise<SaveResult> {
  const params = new URLSearchParams(location.search);
  const code = params.get('code');
  const verifier = session(VERIFIER_KEY);
  const stateOk = params.get('state') != null && params.get('state') === session(STATE_KEY);
  remember(VERIFIER_KEY, null);
  remember(STATE_KEY, null);
  if (!code || !verifier || !stateOk) return { kind: 'fallback', reason: params.get('error') === 'access_denied' ? 'denied' : 'failed' };

  try {
    const token = await exchangeCode(code, verifier);
    const url = await createPlaylist(token, recap);
    remember(playlistKey(recap.id), url);
    return { kind: 'saved', url };
  } catch {
    // Not added in the dashboard (development mode), rate limit, network: the fallback says it kindly
    return { kind: 'fallback', reason: 'failed' };
  }
}

async function exchangeCode(code: string, verifier: string): Promise<string> {
  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri(),
      client_id: CLIENT_ID,
      code_verifier: verifier,
    }),
  });
  if (!response.ok) throw new Error(`token ${response.status}`);
  const body = (await response.json()) as { access_token: string };
  return body.access_token;
}

async function call<T>(token: string, path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...init.headers },
  });
  if (!response.ok) throw new Error(`${path} ${response.status}`);
  return (response.status === 204 ? undefined : await response.json()) as T;
}

type Track = { uri: string };

async function artistId(token: string, name: string): Promise<string | null> {
  const found = await call<{ artists: { items: { id: string }[] } }>(
    token, `/search?type=artist&limit=1&q=${encodeURIComponent(name)}`);
  return found.artists.items[0]?.id ?? null;
}

async function topTracks(token: string, id: string, name: string): Promise<Track[]> {
  try {
    const top = await call<{ tracks: Track[] }>(token, `/artists/${id}/top-tracks?market=from_token`);
    return top.tracks.slice(0, TRACKS_PER_ARTIST);
  } catch {
    // Some apps lose top-tracks access: the artist's most relevant tracks from search do the same job
    const found = await call<{ tracks: { items: Track[] } }>(
      token, `/search?type=track&limit=${TRACKS_PER_ARTIST}&q=${encodeURIComponent(`artist:"${name}"`)}`);
    return found.tracks.items;
  }
}

async function createPlaylist(token: string, recap: Recap): Promise<string> {
  const uris: string[] = [];
  for (const artist of artistsByMinutes(recap)) {
    if (uris.length >= MAX_TRACKS) break;
    const id = artist.spotifyArtistId ?? await artistId(token, artist.name).catch(() => null);
    if (!id) continue;
    const tracks = await topTracks(token, id, artist.name).catch(() => []);
    for (const t of tracks) if (!uris.includes(t.uri) && uris.length < MAX_TRACKS) uris.push(t.uri);
  }
  if (!uris.length) throw new Error('no tracks');

  const me = await call<{ id: string }>(token, '/me');
  const playlist = await call<{ id: string; external_urls: { spotify: string } }>(
    token, `/users/${encodeURIComponent(me.id)}/playlists`,
    { method: 'POST', body: JSON.stringify({ name: playlistName(recap), description: playlistDescription(recap), public: false }) });
  await call(token, `/playlists/${playlist.id}/tracks`, { method: 'POST', body: JSON.stringify({ uris }) });
  return playlist.external_urls.spotify;
}
