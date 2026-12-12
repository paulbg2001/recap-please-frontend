// From what the upload flow read (PhotoPoint, Shot) to what the story needs (Item, Thumb).
import type { PhotoPoint, Shot } from '../types';
import { utcToZone } from '../upload/videoMeta';
import type { Thumb } from './story';
import type { Item } from './types';

/** On the festival's clock, like the backend: a tourist's phone may still be on their home time zone. */
export function festivalTime(takenAt: string, offset: string | null | undefined): string {
  const at = offset && /^[+-]\d{2}:\d{2}$/.test(offset) ? Date.parse(`${takenAt.slice(0, 19)}${offset}`) : NaN;
  return Number.isNaN(at) ? takenAt : utcToZone(at).takenAt;
}

/** A clip with no time can't be placed, so it is left out. */
export function toItems(points: PhotoPoint[], shots: Shot[]): Item[] {
  const videos = new Set(shots.filter((s) => s.video).map((s) => s.id));
  return points.flatMap((p): Item[] => {
    if (!p.takenAt) return [];
    return [{
      id: p.id,
      kind: videos.has(p.id) ? 'video' : 'photo',
      t: festivalTime(p.takenAt, p.offset),
      picked: true,
      ...(p.durationSeconds != null && { durationSec: p.durationSeconds }),
      ...(p.lat != null && p.lng != null && { lat: p.lat, lng: p.lng }),
    }];
  });
}

/** shot → a picture that is already the right way up. */
export function toThumbs(shots: Shot[], upright: ReadonlyMap<string, string>, labels: Record<string, string>): Thumb[] {
  return shots.map((s) => ({
    id: s.id,
    src: s.bigUrl ?? (s.rotate === 0 ? s.url : upright.get(s.id) ?? null),
    label: labels[s.id] ?? s.time ?? '',
    video: !!s.video,
    seconds: s.durationSeconds ?? null,
  }));
}

/** EXIF thumbnails are stored unrotated: turned here once, so that cards, deck and cut can all use a plain image. */
export async function turnUpright(shot: Shot): Promise<string | null> {
  if (!shot.url || shot.rotate === 0) return shot.url;
  try {
    const img = new Image();
    img.src = shot.url;
    await img.decode();
    const sideways = shot.rotate !== 180;
    const canvas = document.createElement('canvas');
    canvas.width = sideways ? img.naturalHeight : img.naturalWidth;
    canvas.height = sideways ? img.naturalWidth : img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((shot.rotate * Math.PI) / 180);
    ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    return canvas.toDataURL('image/jpeg', .85);
  } catch {
    return null;
  }
}
