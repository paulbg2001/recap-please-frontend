// Who is logged in, for this tab only: the JWT the backend gave us, sent as "Authorization: Bearer".
// Fans and organizers are kept apart, so that the dashboard and the fan app don't log each other out.
import type { Session, UserRole } from './types';

const memory = new Map<string, string>();   // private mode: until the page reloads

const key = (role: UserRole) => `session:${role}`;

export function getSession(role: UserRole): Session | null {
  let saved = memory.get(key(role)) ?? null;
  try { saved = sessionStorage.getItem(key(role)) ?? saved; } catch { /* memory only */ }
  if (!saved) return null;
  try { return JSON.parse(saved) as Session; } catch { return null; }
}

export function setSession(session: Session): void {
  const value = JSON.stringify(session);
  memory.set(key(session.role), value);
  try { sessionStorage.setItem(key(session.role), value); } catch { /* memory only */ }
}

export function clearSession(role: UserRole): void {
  memory.delete(key(role));
  try { sessionStorage.removeItem(key(role)); } catch { /* memory only */ }
}
