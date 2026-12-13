import { describe, expect, it } from 'vitest';
import { cleanHandle, contactLinks, handleProblem } from './handles';

describe('instagram and tiktok handles', () => {
  it('keeps the form the apps use', () => {
    expect(cleanHandle('  @Alex.Beach_ ')).toBe('alex.beach_');
    expect(cleanHandle('')).toBeNull();
    expect(cleanHandle(null)).toBeNull();
  });

  it('says when it is not a username', () => {
    expect(handleProblem('instagram', '@alex.bp')).toBeNull();
    expect(handleProblem('instagram', '')).toBeNull();
    expect(handleProblem('instagram', 'instagram.com/alex')).toContain('Instagram');
    expect(handleProblem('tiktok', 'a')).toContain('TikTok');
    expect(handleProblem('tiktok', 'x'.repeat(25))).toContain('TikTok');
  });

  it('links to each profile the twin gave', () => {
    expect(contactLinks({ instagram: 'alex.bp', tiktok: null })).toEqual([
      { app: 'instagram', label: 'Instagram @alex.bp', url: 'https://www.instagram.com/alex.bp/' },
    ]);
    expect(contactLinks({ instagram: null, tiktok: 'maria_bp' })[0].url).toBe('https://www.tiktok.com/@maria_bp');
    expect(contactLinks(null)).toEqual([]);
  });
});
