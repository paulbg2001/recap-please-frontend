// Pure EXIF conversions, kept apart from exifr so they can be tested without files.
import type { Shot } from '../types';

/** "2026:07:08 23:41:05" → "2026-07-08T23:41:05". Phones write festival-local time: no time zone conversion. */
export function exifDateToIso(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const m = /^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(raw.trim());
  if (!m) return null;
  const [, y, mo, d, h, mi, s] = m;
  if (y === '0000') return null;   // cameras with no clock set write zeros
  return `${y}-${mo}-${d}T${h}:${mi}:${s}`;
}

/** EXIF thumbnails are stored unrotated: 3 → 180, 6 → 90, 8 → -90, anything else upright. */
export function orientationToRotate(orientation: unknown): Shot['rotate'] {
  switch (orientation) {
    case 3: return 180;
    case 6: return 90;
    case 8: return -90;
    default: return 0;
  }
}

/** "2026-07-08T23:41:05" → "23:41", the label on each photo. */
export function clockOf(takenAt: string | null): string | null {
  return takenAt ? takenAt.slice(11, 16) : null;
}

/** MOV from iPhone, MP4 from Android; the type is sometimes empty, so the name decides too. */
export function isVideo(file: { type: string; name: string }): boolean {
  return file.type.startsWith('video/') || /\.(mov|mp4|m4v|3gp)$/i.test(file.name);
}

/** A photo or a video. HEIC files sometimes arrive with an empty type, so the name decides. */
export function isMedia(file: { type: string; name: string }): boolean {
  return file.type.startsWith('image/') || /\.(heic|heif)$/i.test(file.name) || isVideo(file);
}
