// from prototype: the share button

export type ShareOutcome = 'shared' | 'cancelled' | 'fallback';

/**
 * Must be called straight from the tap, with the file already built: iOS only opens the share sheet then.
 * `copied` says whether the caption reached the clipboard.
 */
export async function shareStory(file: File, text: string): Promise<{ outcome: ShareOutcome; copied: boolean }> {
  // no await before navigator.share
  const copying: Promise<boolean> = navigator.clipboard
    ? navigator.clipboard.writeText(text).then(() => true, () => false)
    : Promise.resolve(false);

  let outcome: ShareOutcome = 'fallback';
  // image only, so Instagram receives a plain photo it can put on a Story
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      outcome = 'shared';
    } catch (e) {
      if ((e as Error).name === 'AbortError') outcome = 'cancelled'; // closed the share sheet
    }
  }
  return { outcome, copied: await copying };
}
