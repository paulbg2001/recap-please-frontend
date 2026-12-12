// The artists for the Playlist slide, from the recap alone. No Spotify login (cut from the plan): each one opens in Spotify.
import type { Recap } from '../types';

export type PlannedArtist = { name: string; spotifyArtistId: string | null; minutes: number };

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

/** The artist's page when the program has its Spotify id, a search otherwise. */
export function openInSpotifyUrl(artist: PlannedArtist): string {
  return artist.spotifyArtistId
    ? `https://open.spotify.com/artist/${artist.spotifyArtistId}`
    : `https://open.spotify.com/search/${encodeURIComponent(artist.name)}`;
}
