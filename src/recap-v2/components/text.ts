// How the story writes numbers, and the texts a fan shares.
import { formatClock, plural } from '../../lib/format';
import { stageLabel } from '../../story/recapViews';
import type { Nickname, RecapData } from '../types';

/** 42 → "0:42". */
export const clipLength = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`;

/** Under an hour we show minutes, never "0h". */
export function shortHours(hours: number): string {
  return hours >= 1 ? `${Math.round(hours)}h` : `${Math.round(hours * 60)}m`;
}

const tag = '#RecapPlease';
const name = ({ festival }: RecapData) => `${festival.name} ${festival.year}`;

export type SharedExtras = { song: string | null; nickname?: Nickname };

export const cardText = {
  replay: (d: RecapData) => `My ${name(d)} replay: ${shortHours(d.hoursAtStages)} at a stage · ${plural(d.outroNumbers.sets, 'set')} · last one out at ${d.outroNumbers.latestOut}. ${tag}`,
  id: (d: RecapData, { nickname }: SharedExtras) => {
    const id = d.festivalId;
    const rank = id?.rank ? ` (${id.rank.tier}, top ${id.rank.topPercent}%)` : '';
    return `My ${name(d)} festival ID: ${nickname?.name.toUpperCase()}${rank}. ${id?.stats.map((s) => `${s.label} ${s.text}`).join(' · ')}. ${tag}`;
  },
  song: (d: RecapData, { song }: SharedExtras) => `Song of my ${d.festival.name} summer: ${song} by ${d.songGuess?.artist}, filmed at ${formatClock(d.peak?.t ?? '')}. ${tag}`,
  main: (d: RecapData) => `My ${name(d)} main character: ${d.mainCharacter?.mostFilmed.name.toUpperCase()} (${plural(d.mainCharacter?.mostFilmed.count ?? 0, 'clip')}). ${tag}`,
  numbers: (d: RecapData) => `My ${name(d)} in numbers: ${shortHours(d.hoursAtStages)} at a stage · ${plural(d.outroNumbers.sets, 'set')} · ${plural(d.outroNumbers.days, 'night')} · last one out at ${d.outroNumbers.latestOut}. ${tag}`,
};

/** "Copy my story": only the parts this recap has. */
export function storyText(d: RecapData, { song, nickname }: SharedExtras): string {
  const parts = [
    plural(d.outroNumbers.clips, 'clip'),
    `${shortHours(d.hoursAtStages)} at a stage`,
    plural(d.outroNumbers.sets, 'set'),
    d.mainCharacter && `main character: ${d.mainCharacter.mostFilmed.name}`,
    song && `song of my summer: ${song}`,
    nickname && `festival ID: ${nickname.name}`,
    `last one out at ${d.outroNumbers.latestOut}`,
  ];
  return `My ${name(d)} replay: ${parts.filter(Boolean).join(' · ')}. ${tag}`;
}

export type PlaylistRow = { title: string; artist: string; note: string };

/** The song of the peak first, then the set they forgot, then the artists they saw most. Each artist once. */
export function playlist(d: RecapData, song: string | null, remembered: boolean): PlaylistRow[] {
  const rows: PlaylistRow[] = [];
  if (song && d.songGuess && d.peak) rows.push({ title: `${song} — ${d.songGuess.artist}`, artist: d.songGuess.artist, note: `filmed ${formatClock(d.peak.t)}` });
  if (remembered && d.rememberThis) rows.push({ title: d.rememberThis.artist, artist: d.rememberThis.artist, note: `remembered at ${formatClock(d.rememberThis.t)}` });
  for (const a of d.topArtists) rows.push({ title: a.name, artist: a.name, note: `${stageLabel(a.stage)} · Night ${a.night}` });
  return rows.filter((row, i) => rows.findIndex((r) => r.artist === row.artist) === i);
}
