// The data contract: tasks/00-reguli-comune.md. Owned by C; changes only with everyone's agreement.
// The backend DTOs (Java records) use exactly these field names.

import type { Animal, Rank, Stat, StatKey } from './recap-v2/types';

// Un loc de pe harta festivalului (M1). ACTIVITY: roata, photo booth, standuri; dă tokeni BP la check-in (M4).
export type StageType = 'STAGE' | 'SPONSOR_ZONE' | 'ACTIVITY';
export type Stage = { id: number; name: string; type: StageType; lat: number; lng: number; radiusMeters: number; sponsor?: string | null;
  description?: string | null;
  tokens?: number | null;        // tokeni BP pe check-in; null sau 0 = nu dă
  opensAt?: string | null;       // "HH:mm", ora festivalului; ambele null = deschis mereu; closesAt poate fi după miezul nopții
  closesAt?: string | null;
  front?: [number, number][] | null;   // zona din fața scenei, colțuri [lat, lng]
  active?: boolean };            // false: doar în /admin, ascuns pentru fani
export type Slot = { id: number; artist: string; stage: string; startsAt: string; endsAt: string; spotifyArtistId?: string | null };

// Ce trimite browserul pentru fiecare poză. Niciodată poza.
// durationSeconds: doar la videouri; fanul a fost acolo de la takenAt cât ține clipul.
export type PhotoPoint = { id: string; takenAt: string | null; offset?: string | null; lat?: number | null; lng?: number | null;
  durationSeconds?: number | null };

export type MatchStatus = 'MATCHED_GPS' | 'MATCHED_TIME' | 'AMBIGUOUS' | 'AWAY_FROM_STAGES' | 'NO_SET_AT_THAT_TIME' | 'NO_TIME';
export type PhotoMatch = { photoId: string; status: MatchStatus; slot: Slot | null; candidates: Slot[]; distanceMeters: number | null };
export type Concert = { slot: Slot; photos: number; minutes: number; firstPhotoAt: string; lastPhotoAt: string };
export type MatchResult = { photos: PhotoMatch[]; concerts: Concert[] };

export type PersonaKey = 'NIGHT_OWL' | 'STAGE_HOPPER' | 'STAGE_LOYALIST' | 'FRONT_ROW' | 'EXPLORER';
export type Persona = { key: PersonaKey; name: string; line: string };

export type Recap = {
  id: string;                                   // 8 caractere, pentru linkul /r/{id}
  createdAt: string;
  festival: { name: string; year: number; nights: number };
  night: number | null;                          // null = tot festivalul; 1..5 = „Your Night N” (N4)
  photoCount: number;
  concerts: Concert[];                           // sortate după startsAt
  totalMinutes: number;
  favoriteStage: string;
  minutesByStage: Record<string, number>;
  latestPhoto: { at: string; night: number; artist: string | null; stage: string | null };
  peak: { at: string; photos: number; artist: string | null; stage: string | null };
  persona: Persona;
  quiz: { answer: string; minutes: number; nights: number; options: string[] };   // options conține answer, amestecate
  crowd: { yourSets: number; averageSets: number; percentile: number };
  presale: { code: string; expiresAt: string } | null;                          // N1
  points?: { earned: number; total: number; items: { zone: string; points: number; at: string }[] } | null;   // N8
};

// My Profile: ce se păstrează dintr-un recap, pe cont (GET /api/recaps/mine) și pe telefon. Nimic citit din poze, nici ora lor.
// startsAt: ora setului, din program. earnedAt: createdAt-ul recapului. card: null până îl trimite telefonul care l-a arătat.
export type ConcertSnapshot = { artist: string; stage: string; startsAt: string; minutes: number };
export type RecapSnapshot = { recapId: string; earnedAt: string; year: number; festival: string; persona: Persona; concerts: ConcertSnapshot[];
  card: FestivalCard | null };
// Festival ID-ul, exact cum l-a văzut fanul în poveste (PUT /api/recaps/{id}/card). nickname: a câta poreclă (Reroll).
// raw: statisticile măsurate pe telefon, ca alt telefon să arate același card; null dacă nu au fost clipuri.
export type FestivalCard = { name: string; animal: Animal; from: string; stats: Stat[]; rank: Rank | null; nickname: number;
  raw: Partial<Record<StatKey, number>> | null };

export type CreateRecapRequest = {
  photos: PhotoPoint[];
  choices: Record<string, number>;   // photoId → slotId, pentru pozele AMBIGUOUS alese de fan
  shareStats: boolean;               // fanul acceptă statisticile anonime (implicit true)
  night?: number | null;             // N4
  walletId?: string | null;          // N8: portofelul de puncte, din localStorage
};

// Contul Beach, Please! simulat (N6). nights: nopțile cu scanare la intrare.
export type DemoAccount = { id: string; name: string; ticket: 'GA' | 'VIP'; nights: number[] };

// Autentificare (JWT). Contul vine din token, nu din request. account: null pentru guest și organizator.
export type UserRole = 'FAN' | 'ORGANIZER';
export type Session = { token: string; role: UserRole; account: DemoAccount | null };

// Harta festivalului (M1): imaginea organizatorului + 3–8 puncte de calibrare pixel ↔ GPS (pixelii imaginii originale).
// imageUrl e relativ la backend ("/api/map/image?v=…"): se pune în fața lui API_URL.
export type FestivalMap = { imageUrl: string | null; width: number; height: number; calibration: { x: number; y: number; lat: number; lng: number }[] };
// Portofelul anonim de tokeni BP (M4). raffle.entered: false până la tombolă (M6).
export type Wallet = { id: string; total: number; items: { placeId: number; place: string; tokens: number; at: string; night: number }[];
  raffle: { entered: boolean } };
// Tombola (M6). imageUrl e relativ la backend; api.ts îl face absolut. Nimic despre alți fani.
export type RafflePrize = { id: number; name: string; description: string | null; sponsor: string | null; quantity: number; imageUrl: string | null };
export type Raffle = { open: boolean; closesAt: string | null; prizes: RafflePrize[]; totalTickets: number; entrants: number };
// Check-in la o activare (M4). La server ajung doar acestea, niciodată poza.
export type CheckinRequest = { walletId: string; placeId: number; lat: number; lng: number; accuracyMeters: number };
export type CheckinStatus = 'OK' | 'INACTIVE' | 'NOT_FESTIVAL' | 'CLOSED' | 'INACCURATE' | 'TOO_FAR' | 'ALREADY_TODAY';
// tokens: câștigați acum, 0 dacă nu e OK. distanceMeters: doar la TOO_FAR.
export type CheckinResult = { status: CheckinStatus; tokens: number; distanceMeters: number | null; wallet: Wallet };

// Geamănul de festival, anonim. compared: null dacă fanul nu împarte statistici. overlap: 0–1.
// waved / wavedBack: cine a salutat pe cine. waves: câți fani l-au salutat pe acesta.
// connected: amândoi au spus da; abia atunci contact: Instagram/TikTok-ul celuilalt (null dacă n-a dat niciunul).
export type TwinSearch = { compared: number | null; waves: number;
  nearest: { anonId: string; overlap: number; sharedSets: number; waved: boolean; wavedBack: boolean; connected: boolean;
    contact: TwinContact | null } | null };
// Unde îl găsești pe un twin cu care v-ați salutat amândoi. Fără @.
export type TwinContact = { instagram: string | null; tiktok: string | null };
// Notificările de twin: cine te-a salutat (aștepți răspunsul tău) și cu cine ești conectat.
export type TwinInbox = {
  requests: { id: number; anonId: string; sharedSets: number | null; at: string }[];
  connections: { anonId: string; sharedSets: number | null; contact: TwinContact | null; at: string }[];
};
// Profilul fanului (din token): întrebat la primul login, schimbat din My Profile.
// completed: a văzut întrebările (a răspuns sau a sărit peste ele). Handle-urile vin fără @, cu litere mici.
export type FanProfile = { favouriteArtist: string | null; instagram: string | null; tiktok: string | null; completed: boolean };
// Melodiile unui concert, cu ore estimate. Doar concertele cu setlist importat.
export type Setlist = { slotId: number; songs: { title: string; startsAt: string; endsAt: string }[] };
// Propuneri la vot. percent: null până sunt destule voturi.
export type VoteSuggestion = { name: string; percent: number | null };
// Codul de acces prioritar la bilete. Ore locale ale festivalului.
export type PriorityAccess = { code: string; opensAt: string; salesOpenAt: string; used: boolean };

export type RecapEventType = 'SHARE' | 'LINK_VISIT' | 'TICKETS_CLICK' | 'PRESALE_SHOWN' | 'AFTERMOVIE_OPT_IN';

// Doar în browser: miniaturile pozelor fanului, produse de C1, afișate de B (loading, teanc, afiș, imaginea de story).
export type Shot = {
  id: string;              // același id ca în PhotoPoint
  url: string | null;      // miniatură mică (blob: din EXIF sau data: JPEG)
  rotate: 0 | 90 | 180 | -90;  // miniaturile EXIF nu sunt rotite; rotește-le la afișare
  time: string | null;     // "23:41", pentru etichete
  bigUrl: string | null;   // copie ~720px, deja rotită, apare în fundal după loading
  video?: boolean;         // un cadru dintr-un video: url și bigUrl sunt imagini, nu clipul
  durationSeconds?: number | null;
};

// Ce primește fiecare ecran al poveștii (B).
export type SlideProps = { recap: Recap; shots: Shot[]; active: boolean };

// Statistici (A4). null = sub pragul de anonimitate (mai puțin de 10 fani).
export type ConcertStat = { slot: Slot; fans: number | null; avgMinutes: number | null; rating: number | null; ratings: number };
// Cât de des apare fiecare persona, doar în recapuri reale cu shareStats (My Profile). personas: null = sub 10 recapuri în total;
// percent: null = sub 10 recapuri cu persona aceea.
export type PersonaStats = { personas: { key: PersonaKey; percent: number | null }[] | null };
export type Heatmap = { stages: string[]; times: string[]; values: (number | null)[][] };   // values[stageIndex][timeIndex], intervale de 30 min
export type Reach = { recaps: number; shares: number; linkVisits: number; ticketClicks: number; estimatedViews: number; presaleShown: number; presaleUsed: number; aftermovieOptIns: number };
export type SponsorStat = { zone: string; sponsor: string; fans: number | null; avgMinutes: number | null; byHour: (number | null)[] };
// Traficul la activări (M4, pagina din M7). null = sub pragul de anonimitate; byHour: 24 de valori, ora festivalului.
export type ActivationStat = { placeId: number; name: string; sponsor: string | null; checkins: number | null; wallets: number | null; tokens: number | null; byHour: (number | null)[] };
// Cele trei cifre de sus din /admin/activations: fiecare portofel numărat o singură dată; „azi” = ziua de festival (12:00–12:00).
export type ActivationTotals = { checkinsToday: number | null; wallets: number | null; tokens: number | null };
// Tombola în admin (M7, pe API-ul din M6). Premiul așa cum îl vede organizatorul: cu cele inactive și ordinea de tragere.
export type AdminPrize = { id: number; name: string; description: string | null; sponsor: string | null; quantity: number; active: boolean; sort: number; imageUrl: string | null };
export type PrizeInput = { name: string; description: string | null; sponsor: string | null; quantity: number; active: boolean };
// O tragere: emailurile vin mascate („an***@gmail.com”); cele întregi doar în CSV-ul câștigătorilor.
export type RaffleWinner = { prizeId: number; prize: string; walletId: string; tickets: number; emailMasked: string };
export type RaffleDraw = { id: number; at: string; seed: number; ticketsTotal: number; entrants: number; winners: RaffleWinner[] };

// Finalul recapului, setat din /admin/recap; fanii îl citesc (GET /api/recap/settings). Ore locale ale festivalului.
// ticketsUrl null: fără butonul de bilete; priorityAccess cere ticketsOnSaleAt.
export type RecapSettings = { nextGatesOpenAt: string | null; nextDates: string | null; location: string | null; ticketsUrl: string | null;
  ticketsOnSaleAt: string | null; priorityAccess: boolean };
// Votul pentru anul viitor, în admin. votes: null sub 10 voturi. relatedTo: artiști din line-up ai căror fani văd numele întâi.
export type ArtistVotes = { artist: string; votes: number | null };
export type VoteCandidate = { name: string; relatedTo: string[] };
// defaults: lista noastră (related-artists.csv), până salvează organizatorul una; o listă goală revine la ea.
export type VoteCandidates = { candidates: VoteCandidate[]; defaults: boolean };
