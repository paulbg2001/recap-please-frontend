// Reads only time, time zone, GPS and orientation from each photo. The photo itself never leaves the phone.
import exifr from 'exifr';
import type { PhotoPoint, Shot } from '../types';
import { clockOf, exifDateToIso, orientationToRotate } from './exif';

/** Side of the fallback thumbnail, for photos with no EXIF thumbnail (screenshots, some HEICs). */
const THUMB_SIDE = 240;
/** Side of the larger copy shown big (peak stack, poster, story image). */
const BIG_SIDE = 720;
/** How many photos get a larger copy: the most any screen shows big. */
const BIG_COUNT = 7;

type ExifTags = { DateTimeOriginal?: unknown; CreateDate?: unknown; OffsetTimeOriginal?: unknown; Orientation?: unknown };

// from prototype: mapLimit
/** Runs fn over items, at most `limit` at a time, in order of start. */
export async function mapLimit<T>(items: T[], limit: number, fn: (item: T, index: number) => Promise<void>): Promise<void> {
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      await fn(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
}

// from prototype: readShot
/** Time and the thumbnail embedded in the EXIF (a few KB), instead of decoding the full 12 MP photo. Never throws. */
export async function readShot(file: File, id: string): Promise<{ point: PhotoPoint; shot: Shot }> {
  const [tags, gps, thumb] = await Promise.all([
    exifr.parse(file, {
      reviveValues: false,      // the time as text, in local time, no conversions
      translateValues: false,   // Orientation as a number, not "Rotate 90 CW"
      pick: ['DateTimeOriginal', 'CreateDate', 'OffsetTimeOriginal', 'Orientation'],
    }).catch(() => undefined) as Promise<ExifTags | undefined>,
    exifr.gps(file).catch(() => undefined),
    exifr.thumbnailUrl(file).catch(() => undefined),
  ]);

  const takenAt = exifDateToIso(tags?.DateTimeOriginal) ?? exifDateToIso(tags?.CreateDate);
  const offset = typeof tags?.OffsetTimeOriginal === 'string' ? tags.OffsetTimeOriginal : null;
  const hasGps = gps != null && Number.isFinite(gps.latitude) && Number.isFinite(gps.longitude);

  let url = thumb ?? null;
  let rotate = orientationToRotate(tags?.Orientation);
  if (!url) {
    // The browser rotates a decoded image itself
    const small = await decodeScaled(file, THUMB_SIDE);
    url = small ? small.toDataURL('image/jpeg', .8) : null;
    rotate = 0;
  }

  return {
    point: { id, takenAt, offset, lat: hasGps ? gps.latitude : null, lng: hasGps ? gps.longitude : null },
    shot: { id, url, rotate, time: clockOf(takenAt), bigUrl: null },
  };
}

// from prototype: decodeScaled
async function decodeScaled(file: File, maxSide: number): Promise<HTMLCanvasElement | null> {
  try {
    const bmp = await createImageBitmap(file);
    const s = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * s);
    c.height = Math.round(bmp.height * s);
    c.getContext('2d')?.drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close();
    return c;
  } catch {
    return null;   // a format this browser can't decode
  }
}

// from prototype: warmUpLarge, largeCanvas
/** In the background while the first slides play: a ~720px upright copy of the first photos, 2 at a time. */
export async function warmUpLarge(files: File[], shots: Shot[], onShot: (shot: Shot) => void): Promise<void> {
  const count = Math.min(BIG_COUNT, files.length, shots.length);
  await mapLimit(shots.slice(0, count), 2, async (shot, i) => {
    const canvas = await decodeScaled(files[i], BIG_SIDE);
    if (!canvas) return;
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', .85));
    if (blob) onShot({ ...shot, bigUrl: URL.createObjectURL(blob) });
  });
}
