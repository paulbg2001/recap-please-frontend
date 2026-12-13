// Who is logged in: the JWT the backend gave us, sent as "Authorization: Bearer".
// Fans and organizers are kept apart, so that the dashboard and the fan app don't log each other out.
// A fan stays logged in on this device (the app added to the home screen opens without a new login, until the token
// expires); an organizer only in this tab.
import type { Session, UserRole } from './types';

const memory = new Map<string, string>();   // private mode: until the page reloads

const key = (role: UserRole) => `session:${role}`;
const store = (role: UserRole): Storage => (role === 'FAN' ? localStorage : sessionStorage);

export function getSession(role: UserRole): Session | null {
  let saved = memory.get(key(role)) ?? null;
  try { saved = store(role).getItem(key(role)) ?? saved; } catch { /* memory only */ }
  if (!saved) return null;
  try { return JSON.parse(saved) as Session; } catch { return null; }
}

export function setSession(session: Session): void {
  const value = JSON.stringify(session);
  memory.set(key(session.role), value);
  try { store(session.role).setItem(key(session.role), value); } catch { /* memory only */ }
}

export function clearSession(role: UserRole): void {
  memory.delete(key(role));
  try { store(role).removeItem(key(role)); } catch { /* memory only */ }
}
