// My Profile's "About you": what the fan chose at the first login, and the form to change it.
import { useState } from 'react';
import type { FanProfile } from '../types';
import { Button } from '../ui/Button';
import { Kicker } from '../ui/Kicker';
import { toast } from '../ui/toastStore';
import { AboutYouForm } from './AboutYouForm';
import { contactLinks } from './handles';

type Props = {
  /** null while it loads, or when it can't. */
  profile: FanProfile | null;
  artists: string[];
  onSaved: (profile: FanProfile) => void;
};

export function AboutYou({ profile, artists, onSaved }: Props) {
  const [editing, setEditing] = useState(false);
  const links = contactLinks(profile);

  return (
    <section aria-label="About you">
      <Kicker>About you</Kicker>
      <div className="profile-panel">
        {editing ? (
          <AboutYouForm profile={profile} artists={artists} saveLabel="Save" onSaved={(saved) => { onSaved(saved); setEditing(false); toast('Saved.'); }}
            extra={<button type="button" className="linkbtn welcome-skip" onClick={() => setEditing(false)}>Cancel</button>} />
        ) : (
          <div className="flex flex-col gap-[3cqw]">
            <p>Favourite artist: <b>{profile?.favouriteArtist ?? 'not picked yet'}</b></p>
            <p>{links.length ? <>Your twins find you on <b>{links.map((l) => l.label).join(' · ')}</b></> : 'No Instagram or TikTok yet: a twin who says hi back finds nothing.'}</p>
            <Button variant="glass" onClick={() => setEditing(true)}>{profile?.favouriteArtist || links.length ? 'Edit' : 'Add them'}</Button>
          </div>
        )}
      </div>
    </section>
  );
}
