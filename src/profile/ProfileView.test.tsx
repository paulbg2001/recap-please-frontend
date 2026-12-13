import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { DemoAccount, PersonaStats } from '../types';
import { loadHistory, recordRecap } from './history';
import { Profile } from './Profile';
import { ProfileView, type Rarity } from './ProfileView';
import { recapOf } from './testRecaps';
import type { HistorySync } from './useHistory';

const nothing = () => {};
const alex: DemoAccount = { id: 'demo-alex', name: 'Alex', ticket: 'GA', nights: [1, 2, 3] };
const enough: PersonaStats = { personas: [{ key: 'NIGHT_OWL', percent: 60 }, { key: 'EXPLORER', percent: 15 }] };

recordRecap('view', recapOf('aaaaaaaa', '2026-07-11T10:00:00', 'EXPLORER', [['Yeat', '2026-07-08T22:00:00', 100]]));
recordRecap('view', recapOf('bbbbbbbb', '2026-07-13T10:00:00', 'NIGHT_OWL', [['Tyla', '2026-07-09T22:00:00', 60]]));

const readable = (html: string) => html.replaceAll('&#x27;', "'").replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

function text(rarity: Rarity, { profile = 'view', avatarUrl = null as string | null, photoError = null as string | null,
  account = null as DemoAccount | null, sync = 'ready' as HistorySync } = {}) {
  return readable(renderToStaticMarkup(
    <ProfileView
      account={account} avatarUrl={avatarUrl} history={loadHistory(profile)} sync={sync} rarity={rarity} photoError={photoError} photoBusy={false}
      onChangePhoto={nothing} onRemovePhoto={nothing} onBack={nothing} onMakeRecap={nothing}
      onRetry={nothing} onLogin={nothing}
    />,
  ));
}

describe('ProfileView', () => {
  it('shows the rarest card, the numbers and the years that exist', () => {
    const page = text({ status: 'ready', stats: enough });
    expect(page).toMatch(/Your rarest card The Explorer/);
    expect(page).toContain('15% of recaps have it.');
    expect(page).toContain('Artist you spent the most time with Yeat 1h 40m at their concerts');
    expect(page).toContain('Earned 11 Jul 2026 · Rarest');
    expect(page).toContain('Earned 13 Jul 2026');
    expect(page).not.toMatch(/2025|2027|listen|Spotify|favou?rite/i);
  });

  it('never says rarest, nor a percentage, without the numbers for it', () => {
    for (const rarity of [{ status: 'ready', stats: { personas: null } }, { status: 'loading' }, { status: 'failed' }] as Rarity[]) {
      const page = text(rarity);
      expect(page).toMatch(/Your latest card The Night Owl/);
      expect(page).not.toMatch(/rarest|%/i);
      expect(page.includes('Rarity unavailable')).toBe(rarity.status !== 'loading');
    }
  });

  it('invites a fan without history to make a recap', () => {
    const page = text({ status: 'loading' }, { profile: 'nobody' });
    expect(page).toContain('No cards yet');
    expect(page).toContain('Make my recap');
    expect(page).not.toMatch(/most time|Year by year|\d/);
  });

  it('waits for the account before it says there are no cards', () => {
    const waiting = text({ status: 'loading' }, { profile: 'nobody', account: alex, sync: 'loading' });
    expect(waiting).toContain('Getting your cards…');
    expect(waiting).not.toMatch(/No cards yet|Make my recap/);
    expect(text({ status: 'loading' }, { profile: 'nobody', account: alex })).toContain('No cards yet');
  });

  it('tells a failure apart from an empty profile, and keeps the saved cards on screen', () => {
    const empty = text({ status: 'loading' }, { profile: 'nobody', account: alex, sync: 'failed' });
    expect(empty).toContain("Can't reach your account right now. Try again");
    expect(empty).not.toMatch(/No cards yet|saved on this device\./);
    const page = text({ status: 'failed' }, { account: alex, sync: 'failed' });
    expect(page).toContain('These are the cards saved on this device. Try again');
    expect(page).toContain('Your latest card The Night Owl');
    expect(text({ status: 'failed' }, { account: alex, sync: 'expired' })).toContain('Log in again');
  });

  it('says an account keeps its cards, but not the photo', () => {
    const page = text({ status: 'loading' }, { account: alex });
    expect(page).toContain('Your cards are saved to your account. Your profile photo stays on this device only.');
  });

  it('offers to remove a photo only when there is one, and says where things are saved', () => {
    expect(text({ status: 'loading' })).not.toContain('Remove photo');
    const page = text({ status: 'loading' }, { avatarUrl: 'blob:x', photoError: 'Nope.' });
    expect(page).toContain('Change photo Remove photo Nope.');
    expect(page).toContain('saved on this device only');
  });
});

describe('Profile', () => {
  const page = (profile: string, account: DemoAccount | null) => readable(renderToStaticMarkup(
    <Profile
      profile={profile} account={account} avatar={{ url: null, save: async () => {}, remove: async () => {} }}
      onBack={nothing} onMakeRecap={nothing} onLogin={nothing}
      fanProfile={fanProfile} onFanProfile={nothing} artists={['Yeat', 'Tyla']}
    />,
  ));
  const fanProfile = { favouriteArtist: 'Tyla', instagram: 'alex.bp', tiktok: null, completed: true };

  it('shows the favourite artist and where twins find the fan', () => {
    expect(page('guest:me', null)).toContain('Favourite artist: Tyla Your twins find you on Instagram @alex.bp Edit');
  });

  it('opens on the recaps of its own profile, as they were last saved', () => {
    expect(page('guest:me', null)).toContain('No cards yet');
    const recap = recapOf('cccccccc', '2026-07-11T10:00:00', 'EXPLORER', [['Yeat', '2026-07-08T22:00:00', 100]]);
    recordRecap('guest:me', recap);
    expect(page('guest:me', null)).toMatch(/Your latest card The Explorer .* 1 Set /);
    recordRecap('guest:me', recapOf('cccccccc', recap.createdAt, 'NIGHT_OWL', [['Yeat', '2026-07-08T22:00:00', 100], ['Tyla', '2026-07-09T22:00:00', 60]]));
    expect(page('guest:me', null)).toMatch(/Your latest card The Night Owl .* 2 Sets /);
    expect(page('account:demo-alex', alex)).toContain('Getting your cards…');
  });
});
