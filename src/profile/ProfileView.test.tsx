import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { PersonaStats } from '../types';
import { loadHistory, recordRecap } from './history';
import { ProfileView, type Rarity } from './ProfileView';
import { recapOf } from './testRecaps';

const nothing = () => {};
const enough: PersonaStats = { personas: [{ key: 'NIGHT_OWL', percent: 60 }, { key: 'EXPLORER', percent: 15 }] };

recordRecap('view', recapOf('aaaaaaaa', '2026-07-11T10:00:00', 'EXPLORER', [['Yeat', '2026-07-08T22:00:00', 100]]));
recordRecap('view', recapOf('bbbbbbbb', '2026-07-13T10:00:00', 'NIGHT_OWL', [['Tyla', '2026-07-09T22:00:00', 60]]));

function text(rarity: Rarity, { profile = 'view', avatarUrl = null as string | null, photoError = null as string | null } = {}) {
  return renderToStaticMarkup(
    <ProfileView
      account={null} avatarUrl={avatarUrl} history={loadHistory(profile)} rarity={rarity} photoError={photoError} photoBusy={false}
      onChangePhoto={nothing} onRemovePhoto={nothing} onBack={nothing} onMakeRecap={nothing}
    />,
  ).replaceAll('&#x27;', "'").replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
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

  it('offers to remove a photo only when there is one, and says where things are saved', () => {
    expect(text({ status: 'loading' })).not.toContain('Remove photo');
    const page = text({ status: 'loading' }, { avatarUrl: 'blob:x', photoError: 'Nope.' });
    expect(page).toContain('Change photo Remove photo Nope.');
    expect(page).toContain('saved on this device only');
  });
});
