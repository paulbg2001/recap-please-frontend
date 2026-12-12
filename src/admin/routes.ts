// The organizer's pages (M2): one address each, so refresh, links and Back/Forward all work.

export type AdminPageKey = 'overview' | 'map' | 'program' | 'activations' | 'raffle' | 'fans' | 'recap' | 'settings';

export type AdminPageInfo = { key: AdminPageKey; path: string; title: string; description: string };

export const ADMIN_PAGES: AdminPageInfo[] = [
  { key: 'overview', path: '/admin', title: 'Overview', description: 'Who was really at each set, when and where the crowd was, and how far the recaps traveled.' },
  { key: 'map', path: '/admin/map', title: 'Map', description: 'Stages, activations and sponsor zones, on the festival map.' },
  { key: 'program', path: '/admin/program', title: 'Program', description: 'Every set, by day and stage. Upload the program as CSV.' },
  { key: 'activations', path: '/admin/activations', title: 'Activations', description: 'Check-ins and BP tokens at each activation.' },
  { key: 'raffle', path: '/admin/raffle', title: 'Raffle', description: 'Prizes, entries and the draw.' },
  { key: 'fans', path: '/admin/fans', title: 'Fans', description: 'Who fans want next year, the artists they vote from, and who they turned out to be.' },
  { key: 'recap', path: '/admin/recap', title: 'Recap', description: 'What the end of every recap says: next year, the tickets link and priority access.' },
  { key: 'settings', path: '/admin/settings', title: 'Settings', description: 'Demo data and your session.' },
];

/** "/admin/map/" → map. Anything unknown under /admin opens the overview rather than a dead end. */
export function pageFromPath(pathname: string): AdminPageKey {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return ADMIN_PAGES.find((p) => p.path === clean)?.key ?? 'overview';
}

export function pageInfo(key: AdminPageKey): AdminPageInfo {
  return ADMIN_PAGES.find((p) => p.key === key) ?? ADMIN_PAGES[0];
}

/** /admin and everything under it, but not /administrator or /admins. */
export function isAdminPath(pathname: string): boolean {
  return /^\/admin(\/|$)/.test(pathname);
}
