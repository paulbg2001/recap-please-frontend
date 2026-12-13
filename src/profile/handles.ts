// Instagram and TikTok usernames, as the fan types them and as the apps open them. Same rules as the backend.
import type { TwinContact } from '../types';

export type App = 'instagram' | 'tiktok';

const RULES: Record<App, { pattern: RegExp; name: string }> = {
  instagram: { pattern: /^[a-z0-9._]{1,30}$/, name: 'Instagram' },
  tiktok: { pattern: /^[a-z0-9._]{2,24}$/, name: 'TikTok' },
};

/** " @Some.Name" → "some.name"; empty → null. */
export function cleanHandle(typed: string | null | undefined): string | null {
  const handle = (typed ?? '').trim().replace(/^@/, '').toLowerCase();
  return handle || null;
}

/** What's wrong with it, or null. */
export function handleProblem(app: App, typed: string | null | undefined): string | null {
  const handle = cleanHandle(typed);
  return handle && !RULES[app].pattern.test(handle) ? `That doesn't look like your ${RULES[app].name} username.` : null;
}

export function profileUrl(app: App, handle: string): string {
  return app === 'instagram' ? `https://www.instagram.com/${encodeURIComponent(handle)}/` : `https://www.tiktok.com/@${encodeURIComponent(handle)}`;
}

/** The links of a twin's contact, Instagram first. */
export function contactLinks(contact: TwinContact | null | undefined): { app: App; label: string; url: string }[] {
  if (!contact) return [];
  return (['instagram', 'tiktok'] as const).flatMap((app) => {
    const handle = contact[app];
    return handle ? [{ app, label: `${RULES[app].name} @${handle}`, url: profileUrl(app, handle) }] : [];
  });
}
