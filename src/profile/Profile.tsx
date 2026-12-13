// My Profile: the photo, the rarest card, as the recap showed it, the fan's numbers and their years. The photo never leaves this device.
import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { getPersonaStats } from '../api';
import type { DemoAccount, FanProfile } from '../types';
import { Button } from '../ui/Button';
import { Display } from '../ui/Display';
import { Sheet } from '../ui/Sheet';
import { toast } from '../ui/toastStore';
import { AboutYou } from './AboutYou';
import { Avatar } from './Avatar';
import { AVATAR_TYPES, avatarProblem, shrinkAvatar } from './avatarStore';
import { ProfileView, type Rarity } from './ProfileView';
import { useBlobUrl, type AvatarState } from './useAvatar';
import { Twins } from './Twins';
import { useHistory } from './useHistory';
import { useTwinInbox } from './useTwinInbox';

type ProfileProps = {
  /** From profileId(). */
  profile: string;
  account: DemoAccount | null;
  /** The scroll story: its card is the festival ID. In the tap-through one it is the Persona. */
  v2: boolean;
  avatar: AvatarState;
  onBack: () => void;
  onMakeRecap: () => void;
  /** The session ended. */
  onLogin: () => void;
  /** The favourite artist and handles; null while it loads, or when it can't. */
  fanProfile: FanProfile | null;
  onFanProfile: (profile: FanProfile) => void;
  /** The lineup, to pick the favourite from. */
  artists: string[];
};

/** Keyboards continue from the sheet. Not autoFocus: that scrolls the whole app to where the sheet slides in from. */
const focusQuietly = (el: HTMLElement | null) => el?.focus({ preventScroll: true });

const CANT_STORE = "This browser won't let us save it. Private mode, maybe?";

export function Profile({ profile, account, v2, avatar, onBack, onMakeRecap, onLogin, fanProfile, onFanProfile, artists }: ProfileProps) {
  const twins = useTwinInbox(true);
  const { history, sync, retry } = useHistory(profile, account !== null, v2);
  const [rarity, setRarity] = useState<Rarity>({ status: 'loading' });
  const [picked, setPicked] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const preview = useBlobUrl(picked);
  const closePreview = useCallback(() => setPicked(null), []);
  const needsRarity = !v2 && history.length > 0;

  useEffect(() => {
    if (!needsRarity) return;
    let cancelled = false;
    getPersonaStats().then(
      (stats) => { if (!cancelled) setRarity({ status: 'ready', stats }); },
      () => { if (!cancelled) setRarity({ status: 'failed' }); },
    );
    return () => { cancelled = true; };
  }, [needsRarity]);

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';   // so that the same photo can be picked again
    if (!file) return;
    const problem = avatarProblem(file);
    setError(problem);
    if (problem) return;
    setBusy(true);
    try {
      setPicked(await shrinkAvatar(file));
    } catch {
      setError("Couldn't open that photo. Try another one.");
    } finally {
      setBusy(false);
    }
  };

  const store = async (action: () => Promise<void>, done: string) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      toast(done);
    } catch {
      setError(CANT_STORE);
    } finally {
      setBusy(false);
      setPicked(null);
    }
  };

  return (
    <>
      <input ref={input} type="file" accept={AVATAR_TYPES.join(',')} hidden onChange={(e) => void onFile(e)} />
      <ProfileView
        account={account}
        v2={v2}
        avatarUrl={avatar.url}
        history={history}
        sync={sync}
        rarity={rarity}
        photoError={error}
        photoBusy={busy}
        onChangePhoto={() => input.current?.click()}
        onRemovePhoto={() => void store(avatar.remove, 'Photo removed.')}
        onBack={onBack}
        onMakeRecap={onMakeRecap}
        onRetry={retry}
        onLogin={onLogin}
      >
        <AboutYou profile={fanProfile} artists={artists} onSaved={onFanProfile} />
        {twins.inbox && <Twins inbox={twins.inbox} noHandles={!fanProfile?.instagram && !fanProfile?.tiktok} onAnswer={twins.answer} />}
      </ProfileView>
      {picked && (
        <Sheet label="Preview your profile photo" onClose={closePreview}>
          <div className="profile-preview" tabIndex={-1} ref={focusQuietly}>
            <Display as="h3">Looking <span className="text-green">good?</span></Display>
            <Avatar url={preview} name={account?.name ?? null} />
            <Button disabled={busy} onClick={() => void store(() => avatar.save(picked), 'New photo. Nice.')}>Use this photo</Button>
            <Button variant="glass" onClick={closePreview}>Cancel</Button>
          </div>
        </Sheet>
      )}
    </>
  );
}
