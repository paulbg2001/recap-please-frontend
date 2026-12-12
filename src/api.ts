// The only place that calls fetch. Owned by C (task C3 implements every function).
// Routes and bodies: the API table in tasks/00-reguli-comune.md.
import { mockRecap } from './mockRecap';
import type {
  ConcertStat, CreateRecapRequest, Heatmap, MatchResult, PhotoPoint, Reach, Recap, RecapEventType, Slot, Stage,
} from './types';

export const API_URL = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8080';

/** code: the backend's `{ error }` (e.g. "NO_CONCERTS"), or "NETWORK" when the request never got an answer. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

function notImplemented(name: string): never {
  throw new Error(`api.${name}: not implemented yet (C3)`);
}

// Public

export async function getStages(): Promise<Stage[]> {
  return notImplemented('getStages');
}

export async function getLineup(): Promise<Slot[]> {
  return notImplemented('getLineup');
}

export async function match(_photos: PhotoPoint[]): Promise<MatchResult> {
  return notImplemented('match');
}

/** Until C3: answers with mockRecap, so the story works without a backend. */
export async function createRecap(_request: CreateRecapRequest): Promise<Recap> {
  return mockRecap;
}

/** Until C3: answers with mockRecap. */
export async function getRecap(_id: string): Promise<Recap> {
  return mockRecap;
}

/** Until C3: does nothing. Events are counters; a lost one never breaks the flow. */
export async function sendEvent(_recapId: string, _type: RecapEventType): Promise<void> {}

export async function uploadRecapImage(_recapId: string, _png: Blob): Promise<void> {
  return notImplemented('uploadRecapImage');
}

export async function sendRatings(_recapId: string, _ratings: { slotId: number; stars: number }[]): Promise<void> {
  return notImplemented('sendRatings');
}

/** Upload timings from real phones (C1), until the demo. Fire and forget: never blocks or breaks the flow. */
export async function sendDiagnostics(report: { userAgent: string; photos: Record<string, unknown>[] }): Promise<void> {
  try {
    await fetch(`${API_URL}/api/diagnostics`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(report),
    });
  } catch {
    // diagnostics only
  }
}

// Admin (X-Admin-Token)

export async function uploadProgram(_token: string, _stages: File, _slots: File): Promise<{ stages: number; slots: number }> {
  return notImplemented('uploadProgram');
}

export async function getConcertStats(_token: string): Promise<ConcertStat[]> {
  return notImplemented('getConcertStats');
}

export async function getHeatmap(_token: string): Promise<Heatmap> {
  return notImplemented('getHeatmap');
}

export async function getReach(_token: string): Promise<Reach> {
  return notImplemented('getReach');
}

export async function simulate(_token: string, _fans: number): Promise<{ created: number }> {
  return notImplemented('simulate');
}

export async function clearSimulated(_token: string): Promise<{ deleted: number }> {
  return notImplemented('clearSimulated');
}
