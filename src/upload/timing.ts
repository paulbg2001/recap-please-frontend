// from prototype: reportTiming. How long each step took on this phone, sent to the backend's diagnostics log until the demo.
import { sendDiagnostics } from '../api';
import type { Shot } from '../types';

export type TimingMark = 'tap' | 'change' | 'firstTile' | 'allRead' | 'done';

const marks: Partial<Record<TimingMark, number>> = {};

export function resetTiming(): void {
  for (const key of Object.keys(marks) as TimingMark[]) delete marks[key];
}

/** Keeps the first time a step happened. */
export function mark(step: TimingMark): void {
  marks[step] ??= performance.now();
}

function between(from: TimingMark, to: TimingMark): number | null {
  const a = marks[from];
  const b = marks[to];
  return a != null && b != null ? Math.round(b - a) : null;
}

export type TimingReport = {
  kind: 'upload-timing';
  accept: string;
  photos: number;
  types: string;
  avgSizeKb: number;
  tapToFilesMs: number | null;
  filesToFirstTileMs: number | null;
  filesToAllReadMs: number | null;
  filesToStoryMs: number | null;
  exifThumbnails: number;
  videos: number;
};

let lastReport: TimingReport | null = null;

/** The last upload's report, shown on the check screen so it can be read on the phone itself. */
export function getLastReport(): TimingReport | null {
  return lastReport;
}

export function reportTiming(files: File[], shots: Shot[], accept: string): void {
  if (!files.length) return;
  lastReport = {
    kind: 'upload-timing',
    accept,
    photos: files.length,
    types: [...new Set(files.map((f) => f.type || f.name.split('.').pop() || '?'))].join(','),
    avgSizeKb: Math.round(files.reduce((sum, f) => sum + f.size, 0) / files.length / 1024),
    tapToFilesMs: between('tap', 'change'),
    filesToFirstTileMs: between('change', 'firstTile'),
    filesToAllReadMs: between('change', 'allRead'),
    filesToStoryMs: between('change', 'done'),
    exifThumbnails: shots.filter((s) => s.url?.startsWith('blob:')).length,
    videos: shots.filter((s) => s.video).length,
  };
  void sendDiagnostics({ userAgent: navigator.userAgent, photos: [lastReport] });
}
