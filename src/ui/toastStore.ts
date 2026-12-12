let message = { text: '', visible: false };
let timer = 0;
const listeners = new Set<() => void>();

function publish(next: typeof message) {
  message = next;
  listeners.forEach((listener) => listener());
}

/** Short message at the bottom of the app frame. */
export function toast(text: string) {
  clearTimeout(timer);
  publish({ text, visible: true });
  timer = window.setTimeout(() => publish({ text, visible: false }), 1800);
}

export function subscribeToast(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const getToast = () => message;
