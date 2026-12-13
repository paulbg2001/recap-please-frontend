// The first login with an account: the favourite artist and where to find the fan. Asked once; My Profile changes it.
import { saveMyProfile } from '../api';
import { AboutYouForm } from '../profile/AboutYouForm';
import type { DemoAccount, FanProfile } from '../types';
import { Display } from '../ui/Display';
import { Kicker } from '../ui/Kicker';

type Props = {
  account: DemoAccount;
  artists: string[];
  onDone: (profile: FanProfile | null) => void;
};

export function Welcome({ account, artists, onDone }: Props) {
  // A skip is saved too, so the questions don't come back at the next login
  const skip = () => saveMyProfile({ favouriteArtist: null, instagram: null, tiktok: null }).then(onDone, () => onDone(null));

  return (
    <section className="welcome" aria-label="Welcome">
      <div>
        <Kicker>First time here</Kicker>
        <Display as="h1" className="mt-[2cqw]">Hey, <span className="text-green">{account.name}</span></Display>
        <p className="welcome-lead mt-[3cqw]">Two quick things for a better recap. You can change them any time in My Profile.</p>
      </div>
      <AboutYouForm profile={null} artists={artists} saveLabel="Let's go" onSaved={onDone}
        extra={<button type="button" className="linkbtn welcome-skip" onClick={() => void skip()}>Skip for now</button>} />
    </section>
  );
}
