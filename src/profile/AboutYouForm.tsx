// The fan's favourite artist and their Instagram and TikTok: asked at the first login (Welcome), changed in My Profile.
import { useState, type ReactNode } from 'react';
import { saveMyProfile } from '../api';
import type { FanProfile } from '../types';
import { Button } from '../ui/Button';
import { cleanHandle, handleProblem } from './handles';
import './AboutYou.css';

type Props = {
  profile: FanProfile | null;
  /** The festival's lineup, to pick the favourite from. */
  artists: string[];
  saveLabel: string;
  onSaved: (profile: FanProfile) => void;
  /** Under the save button: "Skip for now" at the first login. */
  extra?: ReactNode;
};

export function AboutYouForm({ profile, artists, saveLabel, onSaved, extra }: Props) {
  const [favourite, setFavourite] = useState(profile?.favouriteArtist ?? null);
  const [instagram, setInstagram] = useState(profile?.instagram ?? '');
  const [tiktok, setTiktok] = useState(profile?.tiktok ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const problem = handleProblem('instagram', instagram) ?? handleProblem('tiktok', tiktok);
  // A favourite from an older lineup stays pickable
  const choices = favourite && !artists.includes(favourite) ? [favourite, ...artists] : artists;

  const save = async () => {
    if (problem) return;
    setBusy(true);
    setError(null);
    try {
      onSaved(await saveMyProfile({ favouriteArtist: favourite, instagram: cleanHandle(instagram), tiktok: cleanHandle(tiktok) }));
    } catch {
      setError("Couldn't save it. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="about-you" onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <fieldset>
        <legend>Your favourite artist</legend>
        <p className="about-hint">Your recap checks it against who you actually filmed the most.</p>
        <div className="about-artists" role="radiogroup" aria-label="Your favourite artist">
          {choices.map((name) => (
            <button key={name} type="button" role="radio" aria-checked={favourite === name}
              className={`about-chip ${favourite === name ? 'on' : ''}`} onClick={() => setFavourite(favourite === name ? null : name)}>
              {name}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>Find me on</legend>
        <p className="about-hint">Only your festival twin sees it, and only if you both say hi.</p>
        <label className="about-field">
          <span>Instagram</span>
          <input value={instagram} onChange={(e) => setInstagram(e.target.value)} placeholder="@yourname" maxLength={31}
            autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-invalid={!!handleProblem('instagram', instagram)} />
        </label>
        <label className="about-field">
          <span>TikTok</span>
          <input value={tiktok} onChange={(e) => setTiktok(e.target.value)} placeholder="@yourname" maxLength={25}
            autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-invalid={!!handleProblem('tiktok', tiktok)} />
        </label>
      </fieldset>

      {(problem || error) && <p role="alert" className="about-error">{problem ?? error}</p>}
      <Button type="submit" disabled={busy || !!problem}>{busy ? 'Saving…' : saveLabel}</Button>
      {extra}
    </form>
  );
}
