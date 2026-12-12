// "Saved", "Deleted", errors: one short message at a time, bottom right, 2 seconds.
export type AdminToastMessage = { id: number; text: string; tone: 'ok' | 'error' };

let current: AdminToastMessage | null = null;
let timer = 0;
let next = 1;
const listeners = new Set<() => void>();

function publish(message: AdminToastMessage | null) {
  current = message;
  listeners.forEach((l) => l());
}

export function adminToast(text: string, tone: AdminToastMessage['tone'] = 'ok'): void {
  clearTimeout(timer);
  publish({ id: next++, text, tone });
  timer = window.setTimeout(() => publish(null), 2000);
}

export function subscribeAdminToast(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const getAdminToast = () => current;
