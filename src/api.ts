// The only place that calls fetch. Owned by C (task C3).
// Every request carries the JWT of whoever is logged in; only /api/auth/* goes without one.
// Routes and bodies: the API table in tasks/00-reguli-comune.md.
import { clearSession, getSession, setSession } from './session';
import type {
  ActivationStat, ActivationTotals, AdminPrize, ArtistVotes, CheckinRequest, CheckinResult, ConcertStat, CreateRecapRequest, FanProfile, FestivalMap,
  FestivalCard, Heatmap, MatchResult, PersonaStats, PhotoPoint, PriorityAccess, PrizeInput, Raffle, RaffleDraw, Reach, Recap, RecapEventType, RecapSettings, RecapSnapshot, Session, Setlist, Slot,
  Stage, TwinInbox, TwinSearch, VoteCandidate, VoteCandidates, VoteSuggestion, Wallet,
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

/** organizer: an admin page reading a route fans read too (/api/map, /api/lineup) sends the organizer's token. */
type RequestOptions = { method?: string; json?: unknown; body?: BodyInit; organizer?: boolean };

async function send(path: string, { method = 'GET', json, body }: RequestOptions, token: string | null): Promise<Response> {
  const headers: Record<string, string> = {};
  if (json !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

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

let startingGuest: Promise<Session> | null = null;

/** Whoever isn't logged in is a guest, with a token too: the backend answers nobody without one. */
function guestSession(): Promise<Session> {
  startingGuest ??= send('/api/auth/guest', { method: 'POST' }, null)
    .then((response) => response.json() as Promise<Session>)
    .then((session) => { setSession(session); return session; })
    .finally(() => { startingGuest = null; });
  return startingGuest;
}

async function request(path: string, options: RequestOptions = {}): Promise<Response> {
  if (path.startsWith('/api/admin/') || options.organizer) return send(path, options, getSession('ORGANIZER')?.token ?? null);

  const session = getSession('FAN') ?? await guestSession();
  try {
    return await send(path, options, session.token);
  } catch (e) {
    // A guest's old token is simply replaced. An account has to log in again: the caller sees the 401
    if (!(e instanceof ApiError && e.status === 401) || session.account) throw e;
    if (getSession('FAN')?.token === session.token) clearSession('FAN');
    return send(path, options, (getSession('FAN') ?? await guestSession()).token);
  }
}

async function getJson<T>(path: string, options?: RequestOptions): Promise<T> {
  const response = await request(path, options);
  return response.json() as Promise<T>;
}

/** Fans and organizers alike: the role in the answer says which. */
export async function login(username: string, password: string): Promise<Session> {
  const response = await send('/api/auth/login', { method: 'POST', json: { username, password } }, null);
  const session = await response.json() as Session;
  setSession(session);
  return session;
}

// Fans and guests

export function getStages(): Promise<Stage[]> {
  return getJson('/api/stages');
}

export function getLineup(asOrganizer = false): Promise<Slot[]> {
  return getJson('/api/lineup', { organizer: asOrganizer });
}

/** The festival map (M1). imageUrl comes back relative to the backend; here it's made absolute. */
export async function getFestivalMap(asOrganizer = false): Promise<FestivalMap> {
  const map = await getJson<FestivalMap>('/api/map', { organizer: asOrganizer });
  return { ...map, imageUrl: map.imageUrl && `${API_URL}${map.imageUrl}` };
}

export function match(photos: PhotoPoint[]): Promise<MatchResult> {
  return getJson('/api/match', { method: 'POST', json: { photos } });
}

export function createRecap(recap: CreateRecapRequest): Promise<Recap> {
  return getJson('/api/recaps', { method: 'POST', json: recap });
}

/** The fan placed another photo inside the story: the same recap, computed again. Takes the same body as a new one. */
export function updateRecap(id: string, recap: CreateRecapRequest): Promise<Recap> {
  return getJson(`/api/recaps/${encodeURIComponent(id)}`, { method: 'PUT', json: recap });
}

/** The fan's festival ID stats → where each stands among all fans, 0–100; null under 10 fans or without shareStats. */
export function rankStats<K extends string>(recapId: string, stats: Partial<Record<K, number>>): Promise<Partial<Record<K, number | null>>> {
  return getJson(`/api/recaps/${encodeURIComponent(recapId)}/stats`, { method: 'PUT', json: stats });
}

/** The songs of each set, for the sets the organizer has a setlist of. */
export function getSetlists(asOrganizer = false): Promise<Setlist[]> {
  return getJson('/api/setlists', { organizer: asOrganizer });
}

/** Says hi to the twin. Rejects with 409 when somebody else is nearer by now. */
export async function waveAtTwin(recapId: string, anonId: string): Promise<void> {
  await request(`/api/recaps/${encodeURIComponent(recapId)}/twin/wave`, { method: 'POST', json: { anonId } });
}

/** Four names to vote for, like the fan's own top artists (the favourite first). */
export function getVoteOptions(artists: string[]): Promise<VoteSuggestion[]> {
  return getJson(`/api/votes/options?${new URLSearchParams(artists.map((name) => ['artist', name]))}`);
}

/** The account's own code for next year's tickets. Rejects for guests, and until the sale is announced. */
export function getPriorityAccess(): Promise<PriorityAccess> {
  return getJson('/api/priority-access', { method: 'POST' });
}

/** The other fan with the most sets in common. Only for the fan's own recap. */
export function getTwin(recapId: string): Promise<TwinSearch> {
  return getJson(`/api/recaps/${encodeURIComponent(recapId)}/twin`);
}

export function getRecap(id: string): Promise<Recap> {
  return getJson(`/api/recaps/${encodeURIComponent(id)}`);
}

/** The fan's favourite artist and where to find them, from the token. */
export function getMyProfile(): Promise<FanProfile> {
  return getJson('/api/profile/me');
}

/** Saves the whole profile; empty fields are removed. Also marks the first-login questions as seen. */
export function saveMyProfile(profile: Omit<FanProfile, 'completed'>): Promise<FanProfile> {
  return getJson('/api/profile/me', { method: 'PUT', json: profile });
}

/** Twins who said hi and wait for an answer, and the ones the fan is connected with. */
export function getTwinInbox(): Promise<TwinInbox> {
  return getJson('/api/twins/inbox');
}

export function answerTwin(id: number, accept: boolean): Promise<TwinInbox> {
  return getJson(`/api/twins/inbox/${id}`, { method: 'POST', json: { accept } });
}

/** Every recap of whoever is logged in, oldest first, as My Profile keeps them. */
export function getMyRecaps(): Promise<RecapSnapshot[]> {
  return getJson('/api/recaps/mine');
}

/** The festival ID as the story shows it now. Only for the fan's own recap. */
export async function saveRecapCard(recapId: string, card: FestivalCard): Promise<void> {
  await request(`/api/recaps/${encodeURIComponent(recapId)}/card`, { method: 'PUT', json: card });
}

/** A shared recap opens for anyone; only its owner's profile may keep it. */
export async function isMyRecap(id: string): Promise<boolean> {
  return (await getJson<{ mine: boolean }>(`/api/recaps/${encodeURIComponent(id)}/mine`)).mine;
}

export function getPersonaStats(asOrganizer = false): Promise<PersonaStats> {
  return getJson('/api/stats/personas', { organizer: asOrganizer });
}

/** Next year, the tickets link and priority access, as the organizer set them. */
export function getRecapSettings(asOrganizer = false): Promise<RecapSettings> {
  return getJson('/api/recap/settings', { organizer: asOrganizer });
}

/** "Who should play next year?" (recap v2, track 14): one vote per fan, a name from the list or their own. */
export async function sendVote(artist: string): Promise<void> {
  await request('/api/votes', { method: 'POST', json: { artist } });
}

/** The fan's vote, to keep it locked when they come back. */
export async function getMyVote(): Promise<string | null> {
  return (await getJson<{ artist: string | null }>('/api/votes/mine')).artist;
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

/** A check-in at an activation (M4): the wallet, the place and where the phone is. Never the photo. */
export function checkin(request: CheckinRequest): Promise<CheckinResult> {
  return getJson('/api/checkins', { method: 'POST', json: request });
}

export function getWallet(id: string): Promise<Wallet> {
  return getJson(`/api/wallets/${encodeURIComponent(id)}`);
}

/** The raffle and its prizes (M6). Prize images come back relative to the backend. asOrganizer: for /admin/raffle (M7). */
export async function getRaffle(asOrganizer = false): Promise<Raffle> {
  const raffle = await getJson<Raffle>('/api/raffle', { organizer: asOrganizer });
  return { ...raffle, prizes: raffle.prizes.map((p) => ({ ...p, imageUrl: p.imageUrl && `${API_URL}${p.imageUrl}` })) };
}

/** consent is what the fan ticked; the form doesn't send without it. */
export function enterRaffle(walletId: string, email: string): Promise<Wallet> {
  return getJson(`/api/wallets/${encodeURIComponent(walletId)}/raffle`, { method: 'POST', json: { email, consent: true } });
}

// Organizers only

export function uploadProgram(stages: File, slots: File): Promise<{ stages: number; slots: number }> {
  const form = new FormData();
  form.append('stages', stages);
  form.append('slots', slots);
  return getJson('/api/admin/program', { method: 'POST', body: form });
}

export function saveRecapSettings(settings: RecapSettings): Promise<RecapSettings> {
  return getJson('/api/admin/recap/settings', { method: 'PUT', json: settings });
}

/** Every name fans voted for, the most wanted first. */
export function getVoteResults(): Promise<ArtistVotes[]> {
  return getJson('/api/admin/stats/votes');
}

export function getVoteCandidates(): Promise<VoteCandidates> {
  return getJson('/api/admin/vote/candidates');
}

/** Replaces the whole list; an empty one goes back to ours. */
export function saveVoteCandidates(candidates: VoteCandidate[]): Promise<VoteCandidates> {
  return getJson('/api/admin/vote/candidates', { method: 'PUT', json: { candidates } });
}

/** setlists.csv (artist,stage,startsAt,title,minutes): replaces every setlist, or nothing when a line is wrong. */
export function uploadSetlists(setlists: File): Promise<{ sets: number; songs: number }> {
  const form = new FormData();
  form.append('setlists', setlists);
  return getJson('/api/admin/setlists', { method: 'POST', body: form });
}

export function getConcertStats(): Promise<ConcertStat[]> {
  return getJson('/api/admin/stats/concerts');
}

export function getHeatmap(): Promise<Heatmap> {
  return getJson('/api/admin/stats/heatmap');
}

export function getReach(): Promise<Reach> {
  return getJson('/api/admin/stats/reach');
}

export function getActivationStats(): Promise<ActivationStat[]> {
  return getJson('/api/admin/stats/activations');
}

export function getActivationTotals(): Promise<ActivationTotals> {
  return getJson('/api/admin/stats/activations/totals');
}

export function simulate(fans: number): Promise<{ created: number }> {
  return getJson(`/api/admin/simulate?fans=${fans}`, { method: 'POST' });
}

export function clearSimulated(): Promise<{ deleted: number }> {
  return getJson('/api/admin/simulate', { method: 'DELETE' });
}

/** Every place on the map, the inactive ones too (M1). */
export function getAdminPlaces(): Promise<Stage[]> {
  return getJson('/api/admin/places');
}

/** A place as the map editor sends it (M1): a Stage without its id. */
export type PlaceInput = Omit<Stage, 'id'>;

export function createPlace(place: PlaceInput): Promise<Stage> {
  return getJson('/api/admin/places', { method: 'POST', json: place });
}

export function updatePlace(id: number, place: PlaceInput): Promise<Stage> {
  return getJson(`/api/admin/places/${id}`, { method: 'PUT', json: place });
}

export async function deletePlace(id: number): Promise<void> {
  await request(`/api/admin/places/${id}`, { method: 'DELETE' });
}

/** A new map image (optional) and its calibration: [] or 3–8 points on that image. */
export async function saveFestivalMap(image: File | null, calibration: FestivalMap['calibration']): Promise<FestivalMap> {
  const form = new FormData();
  if (image) form.append('image', image);
  form.append('calibration', new Blob([JSON.stringify(calibration)], { type: 'application/json' }));
  const map = await getJson<FestivalMap>('/api/admin/map', { method: 'PUT', body: form });
  return { ...map, imageUrl: map.imageUrl && `${API_URL}${map.imageUrl}` };
}

// The raffle in /admin (M7, on the M6 API)

/** A new image gets a new address, so that the browser doesn't show the old one from its cache. */
const prizeWithImage = (p: AdminPrize): AdminPrize => ({ ...p, imageUrl: p.imageUrl && `${API_URL}${p.imageUrl}?v=${Date.now()}` });

export async function getAdminPrizes(): Promise<AdminPrize[]> {
  return (await getJson<AdminPrize[]>('/api/admin/prizes')).map(prizeWithImage);
}

function prizeForm(prize: PrizeInput, image: File | null): FormData {
  const form = new FormData();
  form.append('prize', new Blob([JSON.stringify(prize)], { type: 'application/json' }));
  if (image) form.append('image', image);
  return form;
}

export async function createPrize(prize: PrizeInput, image: File | null): Promise<AdminPrize> {
  return prizeWithImage(await getJson<AdminPrize>('/api/admin/prizes', { method: 'POST', body: prizeForm(prize, image) }));
}

/** image: null keeps the current one. */
export async function updatePrize(id: number, prize: PrizeInput, image: File | null): Promise<AdminPrize> {
  return prizeWithImage(await getJson<AdminPrize>(`/api/admin/prizes/${id}`, { method: 'PUT', body: prizeForm(prize, image) }));
}

export async function deletePrize(id: number): Promise<void> {
  await request(`/api/admin/prizes/${id}`, { method: 'DELETE' });
}

/** Every prize id once, in the order they are drawn. */
export async function orderPrizes(ids: number[]): Promise<AdminPrize[]> {
  return (await getJson<AdminPrize[]>('/api/admin/prizes/order', { method: 'PUT', json: { ids } })).map(prizeWithImage);
}

/** closesAt: "2026-07-12T23:59:00", festival time, or null. */
export function configureRaffle(open: boolean, closesAt: string | null): Promise<{ open: boolean; closesAt: string | null }> {
  return getJson('/api/admin/raffle', { method: 'PUT', json: { open, closesAt } });
}

/** seed: null = the server picks one and saves it. */
export function drawRaffle(seed: number | null): Promise<RaffleDraw> {
  return getJson('/api/admin/raffle/draw', { method: 'POST', json: { seed } });
}

export function getRaffleDraws(): Promise<RaffleDraw[]> {
  return getJson('/api/admin/raffle/draws');
}

/** The winners with their full emails: the only place they come out. */
export async function winnersCsv(drawId: number): Promise<Blob> {
  return (await request(`/api/admin/raffle/winners/${drawId}.csv`)).blob();
}

/** stages.csv with every column, for a backup or to edit in a spreadsheet (M1). */
export async function exportPlacesCsv(): Promise<Blob> {
  const response = await request('/api/admin/places/export.csv');
  return response.blob();
}
