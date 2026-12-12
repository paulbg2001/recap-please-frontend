// The only place that calls fetch. Owned by C (task C3).
// Routes and bodies: the API table in tasks/00-reguli-comune.md.
import type {
  ConcertStat, CreateRecapRequest, DemoAccount, Heatmap, MatchResult, PhotoPoint, Reach, Recap, RecapEventType, Slot, Stage,
} from './types';

export const API_URL = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8080';

/** A phone on festival Wi-Fi can be slow, but a fan won't wait longer than this. */
const TIMEOUT_MS = 15_000;

/** code: the backend's `{ error }` (e.g. "NO_CONCERTS"), "NETWORK" when the request never got an answer, or "HTTP_<status>". */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

type RequestOptions = { method?: string; json?: unknown; body?: BodyInit; token?: string };

async function request(path: string, { method = 'GET', json, body, token }: RequestOptions = {}): Promise<Response> {
  const headers: Record<string, string> = {};
  if (json !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers['X-Admin-Token'] = token;

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: json !== undefined ? JSON.stringify(json) : body,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new ApiError(0, 'NETWORK');
  }
  if (!response.ok) {
    const error = await response.json().then((b: { error?: unknown }) => b?.error, () => undefined);
    throw new ApiError(response.status, typeof error === 'string' && error ? error : `HTTP_${response.status}`);
  }
  return response;
}

async function getJson<T>(path: string, options?: RequestOptions): Promise<T> {
  const response = await request(path, options);
  return response.json() as Promise<T>;
}

// Public

export function getStages(): Promise<Stage[]> {
  return getJson('/api/stages');
}

export function getLineup(): Promise<Slot[]> {
  return getJson('/api/lineup');
}

/** The simulated Beach, Please! accounts (N6). */
export function getDemoAccounts(): Promise<DemoAccount[]> {
  return getJson('/api/demo/accounts');
}

export function match(photos: PhotoPoint[]): Promise<MatchResult> {
  return getJson('/api/match', { method: 'POST', json: { photos } });
}

export function createRecap(recap: CreateRecapRequest): Promise<Recap> {
  return getJson('/api/recaps', { method: 'POST', json: recap });
}

export function getRecap(id: string): Promise<Recap> {
  return getJson(`/api/recaps/${encodeURIComponent(id)}`);
}

/** Events are counters: a lost one never breaks the flow. */
export async function sendEvent(recapId: string, type: RecapEventType): Promise<void> {
  try {
    await request(`/api/recaps/${encodeURIComponent(recapId)}/events`, { method: 'POST', json: { type } });
  } catch {
    // counters only
  }
}

export async function uploadRecapImage(recapId: string, png: Blob): Promise<void> {
  const form = new FormData();
  form.append('file', png, 'recap.png');
  await request(`/api/recaps/${encodeURIComponent(recapId)}/image`, { method: 'POST', body: form });
}

export async function sendRatings(recapId: string, ratings: { slotId: number; stars: number }[]): Promise<void> {
  await request(`/api/recaps/${encodeURIComponent(recapId)}/ratings`, { method: 'POST', json: { ratings } });
}

/** Upload timings from real phones (C1), until the demo. Fire and forget: never blocks or breaks the flow. */
export async function sendDiagnostics(report: { userAgent: string; photos: Record<string, unknown>[] }): Promise<void> {
  try {
    await request('/api/diagnostics', { method: 'POST', json: report });
  } catch {
    // diagnostics only
  }
}

// Admin (X-Admin-Token)

export function uploadProgram(token: string, stages: File, slots: File): Promise<{ stages: number; slots: number }> {
  const form = new FormData();
  form.append('stages', stages);
  form.append('slots', slots);
  return getJson('/api/admin/program', { method: 'POST', body: form, token });
}

export function getConcertStats(token: string): Promise<ConcertStat[]> {
  return getJson('/api/admin/stats/concerts', { token });
}

export function getHeatmap(token: string): Promise<Heatmap> {
  return getJson('/api/admin/stats/heatmap', { token });
}

export function getReach(token: string): Promise<Reach> {
  return getJson('/api/admin/stats/reach', { token });
}

export function simulate(token: string, fans: number): Promise<{ created: number }> {
  return getJson(`/api/admin/simulate?fans=${fans}`, { method: 'POST', token });
}

export function clearSimulated(token: string): Promise<{ deleted: number }> {
  return getJson('/api/admin/simulate', { method: 'DELETE', token });
}
