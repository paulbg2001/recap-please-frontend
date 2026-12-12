import { describe, expect, it } from 'vitest';
import { clockOf, exifDateToIso, isMedia, isVideo, orientationToRotate } from './exif';

describe('exifDateToIso', () => {
  it('keeps the local time as written by the phone', () => {
    expect(exifDateToIso('2026:07:08 23:41:05')).toBe('2026-07-08T23:41:05');
    expect(exifDateToIso('2026:07:09 05:12:00')).toBe('2026-07-09T05:12:00');
  });

  it('accepts trailing sub-seconds or spaces', () => {
    expect(exifDateToIso(' 2026:07:08 23:41:05.123 ')).toBe('2026-07-08T23:41:05');
  });

  it('rejects anything that is not an EXIF date', () => {
    expect(exifDateToIso(undefined)).toBeNull();
    expect(exifDateToIso(1720471265)).toBeNull();
    expect(exifDateToIso('yesterday')).toBeNull();
    expect(exifDateToIso('0000:00:00 00:00:00')).toBeNull();
  });
});

describe('orientationToRotate', () => {
  it('maps the EXIF orientations phones use', () => {
    expect(orientationToRotate(1)).toBe(0);
    expect(orientationToRotate(3)).toBe(180);
    expect(orientationToRotate(6)).toBe(90);
    expect(orientationToRotate(8)).toBe(-90);
  });

  it('treats missing or unusual values as upright', () => {
    expect(orientationToRotate(undefined)).toBe(0);
    expect(orientationToRotate(2)).toBe(0);
    expect(orientationToRotate('Rotate 90 CW')).toBe(0);
  });
});

describe('clockOf', () => {
  it('reads the clock from the local time', () => {
    expect(clockOf('2026-07-11T05:12:00')).toBe('05:12');
    expect(clockOf(null)).toBeNull();
  });
});

describe('isMedia', () => {
  it('accepts photos, HEIC files without a type, and videos', () => {
    expect(isMedia({ type: 'image/jpeg', name: 'a.jpg' })).toBe(true);
    expect(isMedia({ type: '', name: 'IMG_0001.HEIC' })).toBe(true);
    expect(isMedia({ type: 'video/quicktime', name: 'IMG_0002.MOV' })).toBe(true);
    expect(isMedia({ type: '', name: 'VID_0003.mp4' })).toBe(true);
    expect(isMedia({ type: 'application/pdf', name: 'ticket.pdf' })).toBe(false);
  });

  it('tells videos apart', () => {
    expect(isVideo({ type: 'video/mp4', name: 'a' })).toBe(true);
    expect(isVideo({ type: '', name: 'IMG_0002.MOV' })).toBe(true);
    expect(isVideo({ type: 'image/heic', name: 'IMG_0001.HEIC' })).toBe(false);
  });
});
