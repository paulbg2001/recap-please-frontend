import { useEffect, useState } from 'react';
import { loadAvatar, removeAvatar, saveAvatar } from './avatarStore';

/** A blob: URL that is revoked as soon as the blob changes or the component goes away. */
export function useBlobUrl(blob: Blob | null): string | null {
  const [made, setMade] = useState<{ blob: Blob; url: string } | null>(null);
  useEffect(() => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    // oxlint-disable-next-line react/set-state-in-effect -- the URL has to be made and revoked in the same place
    setMade({ blob, url });
    return () => URL.revokeObjectURL(url);
  }, [blob]);
  return made && made.blob === blob ? made.url : null;
}

export type AvatarState = {
  url: string | null;
  /** Both reject when this browser can't store it. */
  save: (photo: Blob) => Promise<void>;
  remove: () => Promise<void>;
};

/** The photo of one local profile. Never shows one profile's photo on another. */
export function useAvatar(profile: string): AvatarState {
  const [photos, setPhotos] = useState<Record<string, Blob | null>>({});
  const set = (photo: Blob | null) => setPhotos((all) => ({ ...all, [profile]: photo }));

  useEffect(() => {
    let cancelled = false;
    loadAvatar(profile).then(
      (photo) => { if (!cancelled) setPhotos((all) => ({ ...all, [profile]: photo })); },
      () => { /* no storage: the initial is shown instead */ },
    );
    return () => { cancelled = true; };
  }, [profile]);

  return {
    url: useBlobUrl(photos[profile] ?? null),
    save: async (photo) => { await saveAvatar(profile, photo); set(photo); },
    remove: async () => { await removeAvatar(profile); set(null); },
  };
}
