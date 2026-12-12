// Where the heat of track 06 goes on the organizer's festival map, in pixels of that image.
import { CalibrationError, fromCalibration } from '../../map/mapTransform';
import type { FestivalMap } from '../../types';
import type { PlanStage, RecapData } from '../types';

export type HeatSpot = { name: string; label: string; hours: number; x: number; y: number; radius: number };

/**
 * The map the backend ships with (data/map.jpg) has no GPS calibration, so its stages are placed by hand: the middle of
 * the crowd area in front of each. The letters are the ones printed on the map.
 */
const SHIPPED = {
  width: 1080,
  height: 820,
  crowds: {
    MAIN: { x: 257, y: 590 },    // A
    BEACH: { x: 575, y: 600 },   // C
    CLUB: { x: 768, y: 640 },    // E
  } as Record<string, { x: number; y: number } | undefined>,
};

/** Radius of the longest stay, as a share of the map's width. */
const MAX_RADIUS = .17;
const MIN_RADIUS = .05;

function locator(map: FestivalMap): ((stage: PlanStage) => { x: number; y: number } | undefined) | null {
  if (map.calibration.length) {
    try {
      const { toPixel } = fromCalibration(map.calibration, map.width, map.height);
      return ({ lat, lng }) => toPixel(lat, lng);
    } catch (e) {
      if (e instanceof CalibrationError) return null;
      throw e;
    }
  }
  return map.width === SHIPPED.width && map.height === SHIPPED.height ? ({ label }) => SHIPPED.crowds[label] : null;
}

/** Null when a stage can't be placed on this map: better the stylised plan than heat in the wrong spot. */
export function heatSpots({ plan, zoneHours }: Pick<RecapData, 'plan' | 'zoneHours'>, map: FestivalMap): HeatSpot[] | null {
  const locate = locator(map);
  if (!locate) return null;
  const longest = Math.max(...zoneHours.filter((z) => plan.some((s) => s.name === z.stage)).map((z) => z.hours));
  const spots: HeatSpot[] = [];
  for (const { stage, hours } of zoneHours) {
    const place = plan.find((s) => s.name === stage);
    if (!place) continue;   // a sponsor's zone, not a stage
    const at = locate(place);
    if (!at || at.x < 0 || at.y < 0 || at.x > map.width || at.y > map.height) return null;
    // The area, not the radius, follows the hours: twice the time is twice the heat
    const radius = Math.max(MIN_RADIUS, MAX_RADIUS * Math.sqrt(hours / longest)) * map.width;
    spots.push({ name: stage, label: place.label, hours, ...at, radius });
  }
  return spots.length ? spots : null;
}
