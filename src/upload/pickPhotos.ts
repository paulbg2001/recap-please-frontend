// The system photo and video picker. Call from the tap handler, after showing Prep, so it's already there when the picker
// closes: iOS copies (and may convert) the photos and videos after "Done", which takes seconds.
import { isMedia } from './exif';
import { mark, resetTiming } from './timing';

/** Only wildcards: listing types (image/jpeg) makes iOS convert the photos. No `capture`: a new camera shot isn't from the festival. */
export const PICKER_ACCEPT = 'image/*,video/*';
/** The most a recap reads: the backend takes up to 200 per request. */
export const MAX_SHOTS = 200;

/** Shown on Prep while the phone hands the photos and videos over, one every PREP_LINE_MS. */
export const PREP_LINES = [
  'Pick every shot from the festival days…',
  'Your phone is handing them over…',
  'More shots, a sharper story. Hang tight.',
  'Big festival, big camera roll…',
];
export const PREP_LINE_MS = 2600;

export type Picking = {
  /** The photos and videos, or null when the fan cancelled or picked nothing usable. */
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
    const picked = [...(input.files ?? [])].filter(isMedia).slice(0, MAX_SHOTS);
    finish(picked.length ? picked : null);
  }, { once: true });
  input.addEventListener('cancel', () => finish(null), { once: true });

  input.click();
  return { files, cancel: () => finish(null) };
}
