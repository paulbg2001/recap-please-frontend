import { decodePhoto } from '../upload/readShot';

/** About 20 KB as JPEG: a polaroid to keep, not the photo. It never leaves the phone. */
const SIDE = 360;

export async function thumbnail(file: File): Promise<string | null> {
  const canvas = await decodePhoto(file, SIDE);
  return canvas ? canvas.toDataURL('image/jpeg', .7) : null;
}
