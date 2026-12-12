// What the profile keeps on this device. Nothing here is ever sent to the backend.
const memory = new Map<string, string>();   // storage blocked: until the page reloads

export function read(key: string): string | null {
  try { return localStorage.getItem(key) ?? memory.get(key) ?? null; } catch { return memory.get(key) ?? null; }
}

export function write(key: string, value: string): void {
  memory.set(key, value);
  try { localStorage.setItem(key, value); } catch { /* memory only */ }
}
