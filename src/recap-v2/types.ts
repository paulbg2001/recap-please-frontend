// What the scroll story shows. Every number on screen comes from here, made by computeRecap() (docs/RECAP_PLEASE_UPGRADE.md, section 8).
import type { Recap, Slot, Stage } from '../types';

/** One photo or video, read on the phone. t is festival-local time, like everywhere else. */
export type Item = { id: string; kind: 'photo' | 'video'; t: string; durationSec?: number; lat?: number; lng?: number; picked: boolean };

export type ArtistCount = { name: string; count: number };
export type StatKey = 'lateNight' | 'headliners' | 'frontRow' | 'distance';
export type Animal = 'Wolf' | 'Lion' | 'Tiger' | 'Cheetah';
export type Tier = 'Bronze' | 'Silver' | 'Gold' | 'Platinum' | 'Diamond' | 'Legendary' | 'Mythic';

/** value: how strong the stat is, 0–100, for the ranking and the bar. text: what the fan reads. */
export type Stat = { key: StatKey; label: string; value: number; text: string };
export type Nickname = { name: string; animal: Animal; from: [Stat, Stat] };
export type Rank = { tier: Tier; topPercent: number };

export type SongWindow = { title: string; startsAt: string; endsAt: string };
export type SquadMate = { name: string; setsTogether: number; closestMeters?: number; note?: string };
export type Twin = { anonId: string; overlap: number; sharedSets: number };
export type VoteOption = { name: string; percent?: number };

/** A place on the stylised 300 × 200 festival plan. */
export type PlanStage = { name: string; label: string; x: number; y: number; w: number; h: number; color: string; lat: number; lng: number };

export type RewindPoint = { tMin: number; zone: string; x: number; y: number; clipId?: string };
export type SetSpan = { from: number; to: number; artist: string };

export type RecapData = {
  festival: Recap['festival'];
  clipsPlaced: number;
  topStage: string | null;
  hoursAtStages: number;
  unplacedClip?: { id: string; t: string; candidates: [Slot, Slot] };
  /** favouriteFrom: the app knows it, or it is the artist booked for the most sets. */
  mainCharacter?: { mostFilmed: ArtistCount; favourite?: ArtistCount; favouriteFrom?: 'app' | 'schedule'; runnerUp?: ArtistCount };
  peak?: { t: string; night: number; count: number; stage: string | null; artist: string | null };
  songGuess?: { title: string; artist: string; alternatives: string[] };
  swipeCandidates: string[];
  /** Clip id → where and what it is: "Main · Yeat". Picked clips only. */
  clipLabels: Record<string, string>;
  zoneHours: { stage: string; hours: number }[];
  plan: PlanStage[];
  squad?: SquadMate[];
  mainStage360?: { at: string; night: number; artist: string; stage: string };
  nightRewind?: { night: number; points: RewindPoint[]; schedule: { stage: PlanStage; sets: SetSpan[] }[] };
  rememberThis?: { clipId?: string; t: string; night: number; stage: string; artist: string; minutes: number; items: number; score: number };
  twin?: Twin;
  festivalId?: { stats: Stat[]; nicknames: Nickname[]; rank?: Rank };
  /** What festivalId is made of: shares as 0–1, distance in km. Goes to the backend for the percentiles. */
  rawStats?: Partial<Record<StatKey, number>>;
  voteOptions: VoteOption[];
  topArtists: { name: string; stage: string; night: number }[];
  outroNumbers: { days: number; sets: number; clips: number; latestOut: string; outRaved?: number };
};

/** What only a server that sees everyone can know. All optional: without it, the story goes without those parts. */
export type Aggregates = {
  percentiles?: Partial<Record<StatKey, number>>;
  outRaved?: number;
  twin?: Twin;
  squad?: SquadMate[];
  voteOptions?: VoteOption[];
};

export type RecapInput = {
  recap: Recap;
  /** Empty for a recap opened from a link: then only what the saved recap holds is shown. */
  items: Item[];
  stages: Stage[];
  lineup: Slot[];
  /** Clip id → slot id, for the clips the fan placed. */
  choices?: Record<string, number>;
  favourites?: string[];
  /** Slot id → its songs, with estimated times. */
  setlists?: Record<number, SongWindow[]>;
  /** Stage name → the area right in front of it, as [lat, lng] corners. */
  fronts?: Record<string, [number, number][]>;
  /** The nights an account was scanned in: without GPS, the backend counts only clips from those. Null for guests. */
  scannedNights?: number[] | null;
  aggregates?: Aggregates;
};
