// The stylised festival plan of tracks 06 and 09 (300 × 200), and where each stage sits on it.
import { fromCalibration, type MapTransform } from '../../map/mapTransform';
import type { Stage } from '../../types';
import type { PlanStage } from '../types';

export const PLAN = { width: 300, height: 200 };

/** From the prototype. Any other set of stages is laid out by its GPS positions. */
const KNOWN: Record<string, Omit<PlanStage, 'name' | 'label'>> = {
  MAIN: { x: 150, y: 31, w: 90, h: 34, color: '#62ff3b' },
  CLUB: { x: 253, y: 81, w: 62, h: 34, color: '#ff4fd8' },
  BEACH: { x: 57, y: 143, w: 78, h: 30, color: '#ffc878' },
};
const COLORS = ['#62ff3b', '#ff4fd8', '#ffc878', '#a0c8ff'];

const label = (name: string) => name.replace(/\s+stage$/i, '').toUpperCase();

/** 0–1 along the range of all values; the middle when they are all the same. */
function position(value: number, all: number[]): number {
  const min = Math.min(...all);
  const size = Math.max(...all) - min;
  return size ? (value - min) / size : .5;
}

export function planOf(stages: Stage[]): PlanStage[] {
  const music = stages.filter((s) => s.type === 'STAGE');
  if (music.every((s) => KNOWN[label(s.name)])) {
    return music.map((s) => ({ name: s.name, label: label(s.name), ...KNOWN[label(s.name)] }));
  }
  const lats = music.map((s) => s.lat);
  const lngs = music.map((s) => s.lng);
  return music.map((s, i) => ({
    name: s.name,
    label: label(s.name),
    x: 50 + position(s.lng, lngs) * 200,
    y: 140 - position(s.lat, lats) * 110,
    w: 70,
    h: 30,
    color: COLORS[i % COLORS.length],
  }));
}

/** GPS → plan, fitted on the stages; null when they are fewer than three or on one line. */
export function planTransform(stages: Stage[], plan: PlanStage[]): MapTransform | null {
  const points = plan.flatMap(({ name, x, y }) => {
    const stage = stages.find((s) => s.name === name);
    return stage ? [{ x, y, lat: stage.lat, lng: stage.lng }] : [];
  });
  try { return fromCalibration(points, PLAN.width, PLAN.height); } catch { return null; }
}
