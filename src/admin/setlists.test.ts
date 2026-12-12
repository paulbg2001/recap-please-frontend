import { describe, expect, it } from 'vitest';
import { setlistsTemplate } from './ProgramUpload';

describe('setlists template', () => {
  it('has one line per set, in time order, ready for the songs', () => {
    const csv = setlistsTemplate([
      { id: 2, artist: 'Playboi Carti', stage: 'Main Stage', startsAt: '2026-07-08T23:00:00', endsAt: '2026-07-09T00:45:00' },
      { id: 1, artist: 'Tyla', stage: 'Beach Stage', startsAt: '2026-07-08T20:30:00', endsAt: '2026-07-08T23:15:00' },
    ]);
    expect(csv.split('\n')).toEqual([
      'artist,stage,startsAt,title,minutes',
      'Tyla,Beach Stage,2026-07-08T20:30:00,,',
      'Playboi Carti,Main Stage,2026-07-08T23:00:00,,',
      '',
    ]);
  });

  it('quotes a name with a comma', () => {
    const csv = setlistsTemplate([{ id: 1, artist: 'Earth, Wind & Fire', stage: 'Main Stage', startsAt: '2026-07-08T20:30:00', endsAt: '2026-07-08T22:00:00' }]);
    expect(csv).toContain('"Earth, Wind & Fire",Main Stage');
  });
});
