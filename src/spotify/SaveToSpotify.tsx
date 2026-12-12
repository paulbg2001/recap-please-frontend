// For the Playlist slide (B4 places it: <SaveToSpotify recap={recap} />): one "Open in Spotify" link per artist seen,
// most minutes first. The real "Save to Spotify" playlist was cut: Spotify's development mode needs every fan added by hand.
import type { Recap } from '../types';
import { artistsByMinutes, openInSpotifyUrl } from './plan';

/** Enough for the screen; the rest are a scroll nobody does. */
const MAX_ARTISTS = 5;

export function SaveToSpotify({ recap }: { recap: Recap }) {
  return (
    <ul className="flex flex-col gap-[1.4cqh]" data-interactive>
      {artistsByMinutes(recap).slice(0, MAX_ARTISTS).map((artist) => (
        <li key={artist.name}>
          <a
            className="btn glass flex w-full items-center justify-center truncate"
            href={openInSpotifyUrl(artist)}
            target="_blank"
            rel="noreferrer"
          >
            {artist.name} · Open in Spotify
          </a>
        </li>
      ))}
    </ul>
  );
}
