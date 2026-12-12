// Rule 10: one night as a path on the plan, from 18:00 to 06:00.
import { formatClock } from '../../lib/format';
import type { MapTransform } from '../../map/mapTransform';
import type { Slot } from '../../types';
import { PLAN } from '../data/mapPlan';
import type { PlanStage, RecapData, RewindPoint } from '../types';
import type { Placed } from './placement';
import { DAY, HOUR, MINUTE, ms } from './time';

export const NIGHT_MINUTES = 720;
/** Clips this close in time, at the same place, are one point. */
const MERGE = 5;
const MIN_POINTS = 3;
/** Keeps the dot inside the plan, for a clip from the edge of the festival. */
const EDGE = 8;

const clamp = (value: number, max: number) => Math.min(max - EDGE, Math.max(EDGE, value));

export function nightRewind(placed: Placed[], lineup: Slot[], plan: PlanStage[], transform: MapTransform | null,
  firstDay: number): RecapData['nightRewind'] {
  const minute = (at: number, night: number) => (at - (firstDay + night - 1) * DAY - 18 * HOUR) / MINUTE;

  const located = new Map<number, number>();
  const byNight = new Map<number, RewindPoint[]>();
  for (const clip of placed) {
    const tMin = minute(clip.at, clip.night);
    const stage = plan.find((s) => s.name === clip.zone);
    const spot = clip.lat != null && clip.lng != null && transform ? transform.toPixel(clip.lat, clip.lng) : stage;
    if (clip.zone === null || !spot || tMin < 0 || tMin > NIGHT_MINUTES) continue;
    located.set(clip.night, (located.get(clip.night) ?? 0) + 1);
    const points = byNight.get(clip.night) ?? [];
    byNight.set(clip.night, points);
    const previous = points.at(-1);
    if (previous && previous.zone === clip.zone && tMin - previous.tMin < MERGE) continue;
    points.push({
      tMin,
      zone: clip.zone,
      x: clamp(spot.x, PLAN.width),
      y: clamp(spot.y, PLAN.height),
      ...(clip.picked && { clipId: clip.id }),
      label: `${formatClock(clip.t)} · ${clip.set?.artist ?? stage?.label ?? 'On the move'}`,
    });
  }

  const night = [...located].sort((a, b) => b[1] - a[1])[0]?.[0];
  const points = night === undefined ? [] : byNight.get(night) ?? [];
  if (night === undefined || points.length < MIN_POINTS) return undefined;
  return {
    night,
    points,
    schedule: plan.slice(0, 3).map((stage) => ({
      stage,
      sets: lineup.filter((s) => s.stage === stage.name)
        .map((s) => ({ from: minute(ms(s.startsAt), night), to: minute(ms(s.endsAt), night), artist: s.artist }))
        .filter((s) => s.to > 0 && s.from < NIGHT_MINUTES),
    })),
  };
}

/** Where the dot is at minute t, and how many points it has passed. */
export function dotAt(points: RewindPoint[], t: number): { x: number; y: number; passed: number } {
  const next = points.findIndex((p) => t <= p.tMin);
  const last = points[points.length - 1];
  if (next < 0) return { x: last.x, y: last.y, passed: points.length };
  if (next === 0) return { x: points[0].x, y: points[0].y, passed: 0 };
  const [a, b] = [points[next - 1], points[next]];
  const f = (t - a.tMin) / (b.tMin - a.tMin || 1);
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, passed: next };
}

/** 18:00 plus t minutes, as "01:12". */
export function rewindClock(t: number): string {
  const m = (18 * 60 + Math.floor(t)) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}
