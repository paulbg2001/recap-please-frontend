import { describe, expect, it } from 'vitest';
import { ADMIN_PAGES, isAdminPath, pageFromPath, pageInfo } from './routes';

describe('admin routes', () => {
  it('finds each page by its address, with or without a trailing slash', () => {
    for (const page of ADMIN_PAGES) {
      expect(pageFromPath(page.path)).toBe(page.key);
      expect(pageFromPath(`${page.path}/`)).toBe(page.key);
    }
  });

  it('opens the overview for an unknown address under /admin', () => {
    expect(pageFromPath('/admin/nothing-here')).toBe('overview');
    expect(pageFromPath('/admin/map/extra')).toBe('overview');
  });

  it('tells admin addresses from fan ones', () => {
    expect(isAdminPath('/admin')).toBe(true);
    expect(isAdminPath('/admin/')).toBe(true);
    expect(isAdminPath('/admin/raffle')).toBe(true);
    expect(isAdminPath('/administrator')).toBe(false);
    expect(isAdminPath('/recap/abc12345')).toBe(false);
  });

  it('describes every page', () => {
    expect(pageInfo('map').title).toBe('Map');
    expect(new Set(ADMIN_PAGES.map((p) => p.path)).size).toBe(ADMIN_PAGES.length);
  });
});
