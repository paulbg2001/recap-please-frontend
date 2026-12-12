// What goes into the playlist, decided from the recap alone (no Spotify calls), so it can be tested.
import { formatHours } from './hours';
import type { Recap } from '../types';

export type PlannedArtist = { name: string; spotifyArtistId: string | null; minutes: number };

/** Top tracks taken from each artist. */
export const TRACKS_PER_ARTIST = 3;
/** Spotify adds up to 100 per request; past 30 it stops feeling like "your" festival. */
export const MAX_TRACKS = 30;

/** Each artist once (a headliner can play two nights), most minutes first. */
export function artistsByMinutes(recap: Recap): PlannedArtist[] {
  const byName = new Map<string, PlannedArtist>();
  for (const { slot, minutes } of recap.concerts) {
    const seen = byName.get(slot.artist);
    if (seen) {
      seen.minutes += minutes;
      seen.spotifyArtistId ??= slot.spotifyArtistId ?? null;
    } else {
      byName.set(slot.artist, { name: slot.artist, spotifyArtistId: slot.spotifyArtistId ?? null, minutes });
    }
  }
  return [...byName.values()].sort((a, b) => b.minutes - a.minutes);
}

export function playlistName(recap: Recap): string {
  return `${recap.festival.name} ${recap.festival.year} — Replay`;
}

/** "Made with Recap, Please! · 14 sets, 31h at the stage" */
export function playlistDescription(recap: Recap): string {
  return `Made with Recap, Please! · ${recap.concerts.length} sets, ${formatHours(recap.totalMinutes)} at the stage`;
}

/** Search link for the fallback, when we can't make the playlist. */
export function openInSpotifyUrl(artist: PlannedArtist): string {
  return artist.spotifyArtistId
    ? `https://open.spotify.com/artist/${artist.spotifyArtistId}`
    : `https://open.spotify.com/search/${encodeURIComponent(artist.name)}`;
}
