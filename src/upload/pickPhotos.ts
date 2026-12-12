// The system photo picker. Call from the tap handler, after showing Prep, so it's already there when the picker closes:
// iOS copies (and may convert) the photos after "Done", which takes seconds.
import { isPhoto } from './exif';
import { mark, resetTiming } from './timing';

/** Exactly image/*: listing types makes iOS convert the photos. No `capture`: new camera photos have no festival EXIF. */
export const PICKER_ACCEPT = 'image/*';

/** Shown on Prep while the phone hands the photos over, one every PREP_LINE_MS. */
export const PREP_LINES = [
  'Pick your best 20 festival shots…',
  'Your phone is handing them over…',
  'Fewer photos, faster recap. Hang tight.',
  'Big festival, big camera roll…',
];
export const PREP_LINE_MS = 2600;

export type Picking = {
  /** The photos, or null when the fan cancelled or picked nothing usable. */
  files: Promise<File[] | null>;
  /** Prep's Cancel button. */
  cancel: () => void;
};

export function pickPhotos(): Picking {
  resetTiming();
  mark('tap');

  const input = document.createElement('input');
  input.type = 'file';
  input.accept = PICKER_ACCEPT;
  input.multiple = true;
  input.hidden = true;
  // In the document: iOS Safari ignores click() on a detached input
  document.body.append(input);

  let finish: (files: File[] | null) => void = () => {};
  const files = new Promise<File[] | null>((resolve) => {
    finish = (result) => {
      input.remove();
      resolve(result);
    };
  });

  input.addEventListener('change', () => {
    mark('change');
    const picked = [...(input.files ?? [])].filter(isPhoto);
    finish(picked.length ? picked : null);
  }, { once: true });
  input.addEventListener('cancel', () => finish(null), { once: true });

  input.click();
  return { files, cancel: () => finish(null) };
}
