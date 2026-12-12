// The stylised festival plan of tracks 06 and 09 (300 × 200), and where each stage sits on it.
import { distanceMeters } from '../../map/mapTransform';
import type { Stage } from '../../types';
import type { PlanStage } from '../types';

export const PLAN = { width: 300, height: 200 };

/** From the prototype. Any other set of stages is laid out by its GPS positions. */
const KNOWN: Record<string, Omit<PlanStage, 'name' | 'label' | 'lat' | 'lng'>> = {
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

/** names: the stages the recap knows, for when the program didn't load. */
export function planOf(stages: Stage[], names: string[] = []): PlanStage[] {
  if (!stages.length) {
    return [...new Set(names)].map((name, i, all) => ({
      name, label: label(name), lat: 0, lng: 0,
      ...(KNOWN[label(name)] ?? { x: 300 * (i + .5) / all.length, y: 100, w: 70, h: 30, color: COLORS[i % COLORS.length] }),
    }));
  }
  const music = stages.filter((s) => s.type === 'STAGE');
  if (music.every((s) => KNOWN[label(s.name)])) {
    return music.map((s) => ({ name: s.name, label: label(s.name), lat: s.lat, lng: s.lng, ...KNOWN[label(s.name)] }));
  }
  const lats = music.map((s) => s.lat);
  const lngs = music.map((s) => s.lng);
  return music.map((s, i) => ({
    name: s.name,
    label: label(s.name),
    lat: s.lat,
    lng: s.lng,
    x: 50 + position(s.lng, lngs) * 200,
    y: 140 - position(s.lat, lats) * 110,
    w: 70,
    h: 30,
    color: COLORS[i % COLORS.length],
  }));
}

const inside = (value: number) => Math.max(-1, Math.min(1, value));

/**
 * GPS → plan. The plan is stylised and the real stages lie almost on one line, so a fitted transform would turn a few
 * metres of GPS error into half a map. Instead: at a stage, a small step inside its box; elsewhere, between the stages,
 * pulled towards the closer ones.
 */
export function planSpot(lat: number, lng: number, zone: string, stages: Stage[], plan: PlanStage[]): { x: number; y: number } | null {
  const known = plan.flatMap((place) => {
    const stage = stages.find((s) => s.name === place.name);
    return stage ? [{ place, stage, meters: distanceMeters(stage.lat, stage.lng, lat, lng) }] : [];
  });
  const at = known.find((k) => k.place.name === zone);
  if (at) {
    const { place, stage } = at;
    const north = Math.sign(lat - stage.lat) * distanceMeters(stage.lat, stage.lng, lat, stage.lng);
    const east = Math.sign(lng - stage.lng) * distanceMeters(stage.lat, stage.lng, stage.lat, lng);
    return { x: place.x + inside(east / stage.radiusMeters) * place.w * .35, y: place.y - inside(north / stage.radiusMeters) * place.h * .35 };
  }
  if (!known.length) return null;
  const pulls = known.map((k) => 1 / (k.meters + 1) ** 2);
  const total = pulls.reduce((sum, w) => sum + w, 0);
  const mean = (of: (place: PlanStage) => number) => known.reduce((sum, k, i) => sum + of(k.place) * pulls[i], 0) / total;
  return { x: mean((s) => s.x), y: mean((s) => s.y) };
}
