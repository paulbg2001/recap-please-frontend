// The "Save to Spotify" button for the Playlist slide (B4 places it: <SaveToSpotify recap={recap} />).
// Saved: "Open in Spotify ✓". Anything goes wrong: one "Open in Spotify" link per artist instead.
import { useState } from 'react';
import type { Recap } from '../types';
import { Button } from '../ui/Button';
import { toast } from '../ui/toastStore';
import { artistsByMinutes, openInSpotifyUrl } from './plan';
import { rememberFallback, savedPlaylistUrl, saveToSpotify, usedFallback } from './spotify';

type Status = 'idle' | 'working' | 'saved' | 'fallback';

const FALLBACK_TOAST = "Spotify said no for now. Here's everyone you saw.";

export function SaveToSpotify({ recap }: { recap: Recap }) {
  const [url, setUrl] = useState(() => savedPlaylistUrl(recap.id));
  const [status, setStatus] = useState<Status>(() => (url ? 'saved' : usedFallback(recap.id) ? 'fallback' : 'idle'));

  const save = async () => {
    setStatus('working');
    const result = await saveToSpotify(recap);
    if (result.kind === 'saved') {
      setUrl(result.url);
      setStatus('saved');
    } else if (result.kind === 'fallback') {
      rememberFallback(recap.id);
      setStatus('fallback');
      toast(FALLBACK_TOAST);
    }
    // redirecting: the page is on its way to Spotify
  };

  if (status === 'saved' && url) {
    return (
      <a className="btn inline-flex w-full items-center justify-center" href={url} target="_blank" rel="noreferrer" data-interactive>
        Open in Spotify ✓
      </a>
    );
  }

  if (status === 'fallback') {
    return (
      <ul className="flex flex-col gap-[1.4cqh]" data-interactive>
        {artistsByMinutes(recap).slice(0, 5).map((artist) => (
          <li key={artist.name}>
            <a className="btn glass flex w-full items-center justify-center truncate" href={openInSpotifyUrl(artist)} target="_blank" rel="noreferrer">
              {artist.name} · Open in Spotify
            </a>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <Button interactive className="w-full" disabled={status === 'working'} onClick={() => void save()}>
      {status === 'working' ? 'Opening Spotify…' : 'Save to Spotify'}
    </Button>
  );
}
