// The profile photo: a small copy in this browser's IndexedDB, one per local profile. It never leaves the device.

export const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_MB = 15;
/** Side of the saved square, in px: sharp at the largest size we show it. */
const SIZE = 512;

const DB = 'recap-profile';
const STORE = 'avatars';

/** What's wrong with a picked file, in human words; null when it's fine. */
export function avatarProblem({ type, size }: { type: string; size: number }): string | null {
  if (!AVATAR_TYPES.includes(type)) return 'Pick a JPG, PNG or WebP photo.';
  if (size > MAX_MB * 1024 * 1024) return `That photo is too big. Keep it under ${MAX_MB} MB.`;
  return null;
}

/** A small square from the middle of the photo. Redrawn, so the original and its EXIF are left behind. Throws if it isn't an image. */
export async function shrinkAvatar(file: Blob): Promise<Blob> {
  const image = await createImageBitmap(file);
  try {
    const side = Math.min(image.width, image.height);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = Math.min(side, SIZE);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No canvas');
    ctx.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) => {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No image'))), 'image/jpeg', .88);
    });
  } finally {
    image.close();
  }
}

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction(STORE, mode);
      const request = action(transaction.objectStore(STORE));
      // Not on the request: only a complete transaction is really on disk
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

export async function loadAvatar(profile: string): Promise<Blob | null> {
  return (await run<Blob | undefined>('readonly', (store) => store.get(profile))) ?? null;
}

export async function saveAvatar(profile: string, photo: Blob): Promise<void> {
  await run('readwrite', (store) => store.put(photo, profile));
}

export async function removeAvatar(profile: string): Promise<void> {
  await run('readwrite', (store) => store.delete(profile));
}
