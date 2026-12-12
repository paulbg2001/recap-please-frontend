import { afterEach, describe, expect, it, vi } from 'vitest';
import { shareStory } from './share';

const file = new File(['png'], 'replay-please.png', { type: 'image/png' });
const clipboard = { writeText: () => Promise.resolve() };
afterEach(() => vi.unstubAllGlobals());

describe('shareStory', () => {
  it('shares the file only and copies the caption', async () => {
    const share = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { clipboard, canShare: () => true, share });
    expect(await shareStory(file, 'caption')).toEqual({ outcome: 'shared', copied: true });
    expect(share).toHaveBeenCalledWith({ files: [file] });
  });

  it('does nothing more when the fan closes the share menu', async () => {
    const abort = Object.assign(new Error('closed'), { name: 'AbortError' });
    vi.stubGlobal('navigator', { clipboard, canShare: () => true, share: () => Promise.reject(abort) });
    expect((await shareStory(file, 'caption')).outcome).toBe('cancelled');
  });

  it('falls back without the Web Share API or a clipboard', async () => {
    vi.stubGlobal('navigator', {});
    expect(await shareStory(file, 'caption')).toEqual({ outcome: 'fallback', copied: false });
  });
});
