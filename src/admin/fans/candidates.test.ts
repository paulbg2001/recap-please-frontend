import { describe, expect, it } from 'vitest';
import { changed, clean, move, nameKey, problem, withOrigin } from './candidates';

describe('vote candidates', () => {
  const list = [{ name: 'Travis Scott', relatedTo: ['Don Toliver'] }, { name: ' Central   Cee ', relatedTo: [] }];

  it('cleans names and drops empty rows', () => {
    expect(clean([...list, { name: '  ', relatedTo: ['Yeat'] }])).toEqual([
      { name: 'Travis Scott', relatedTo: ['Don Toliver'] }, { name: 'Central Cee', relatedTo: [] },
    ]);
  });

  it('knows a real change from spaces', () => {
    expect(changed(clean(list), list)).toBe(false);
    expect(changed(list, [...list, { name: 'Tems', relatedTo: [] }])).toBe(true);
    expect(changed(list, move(list, 0, 1))).toBe(true);
  });

  it('refuses twins, long names and artists already in the lineup', () => {
    expect(problem(list, ['Yeat'])).toBeNull();
    expect(problem([...list, { name: 'travis  scott', relatedTo: [] }], [])).toContain('twice');
    expect(problem([{ name: 'Rosalía', relatedTo: [] }, { name: 'ROSALIA', relatedTo: [] }], [])).toContain('twice');
    expect(problem([{ name: 'x'.repeat(41), relatedTo: [] }], [])).toContain('40');
    expect(problem([{ name: 'yeat', relatedTo: [] }], ['Yeat'])).toContain('lineup');
  });

  it('moves a row and stays inside the list', () => {
    expect(move([1, 2, 3], 2, 0)).toEqual([3, 1, 2]);
    expect(move([1, 2, 3], 0, -1)).toEqual([1, 2, 3]);
  });

  it('marks which results were on the list', () => {
    expect(withOrigin([{ artist: 'central cee', votes: 12 }, { artist: 'Nemzzz', votes: null }], list))
      .toEqual([{ artist: 'central cee', votes: 12, offered: true }, { artist: 'Nemzzz', votes: null, offered: false }]);
    expect(nameKey(' Rosalía  ')).toBe('rosalia');
  });
});
