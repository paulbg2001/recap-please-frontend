// Pixels of the festival map image ↔ GPS (M3; the fan screens use it too, M5). Pure functions, tested.
// The map is illustrated, not to scale: an affine fit by least squares on 3–8 points spread over it is close enough
// for circles of tens of metres, and each point's error says where it isn't.

export type CalibrationPoint = { x: number; y: number; lat: number; lng: number };
export type MapTransform = {
  toLatLng: (x: number, y: number) => { lat: number; lng: number };
  toPixel: (lat: number, lng: number) => { x: number; y: number };
};

/** Metres per degree of latitude; a degree of longitude is this times cos(latitude). */
const METERS_PER_DEGREE = 111_320;
/** The points' triangle must cover at least this share of the image, or they are as good as a line. */
const MIN_TRIANGLE_SHARE = 0.01;

export class CalibrationError extends Error {}

/** Solves the 3×3 system m·v = r (Cramer). Null when it has no single answer. */
function solve3(m: number[][], r: number[]): number[] | null {
  const det = (a: number[][]) =>
    a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1])
    - a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0])
    + a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0]);
  const d = det(m);
  if (!Number.isFinite(d) || Math.abs(d) < 1e-12) return null;
  return [0, 1, 2].map((col) => det(m.map((row, i) => row.map((v, j) => (j === col ? r[i] : v)))) / d);
}

/** Area of the largest triangle three of the points make on the image. */
function largestTriangle(points: CalibrationPoint[]): number {
  let best = 0;
  for (let a = 0; a < points.length; a++) {
    for (let b = a + 1; b < points.length; b++) {
      for (let c = b + 1; c < points.length; c++) {
        const [p, q, r] = [points[a], points[b], points[c]];
        best = Math.max(best, Math.abs((q.x - p.x) * (r.y - p.y) - (r.x - p.x) * (q.y - p.y)) / 2);
      }
    }
  }
  return best;
}

/**
 * The affine transform that fits the points best: lat = a·x + b·y + c, lng = d·x + e·y + f.
 * width and height: the image's, to tell a triangle from a line.
 */
export function fromCalibration(points: CalibrationPoint[], width: number, height: number): MapTransform {
  if (points.length < 3) throw new CalibrationError('Add at least 3 points.');
  if (largestTriangle(points) < MIN_TRIANGLE_SHARE * width * height) {
    throw new CalibrationError('Pick points that form a triangle, spread across the map.');
  }
  // Normal equations of the least squares fit, the same matrix for lat and lng
  let sxx = 0, sxy = 0, sx = 0, syy = 0, sy = 0;
  const lat = [0, 0, 0];
  const lng = [0, 0, 0];
  for (const p of points) {
    sxx += p.x * p.x; sxy += p.x * p.y; sx += p.x; syy += p.y * p.y; sy += p.y;
    lat[0] += p.x * p.lat; lat[1] += p.y * p.lat; lat[2] += p.lat;
    lng[0] += p.x * p.lng; lng[1] += p.y * p.lng; lng[2] += p.lng;
  }
  const m = [[sxx, sxy, sx], [sxy, syy, sy], [sx, sy, points.length]];
  const [a, b, c] = solve3(m, lat) ?? [];
  const [d, e, f] = solve3(m, lng) ?? [];
  const det = a * e - b * d;
  if (![a, b, c, d, e, f].every(Number.isFinite) || Math.abs(det) < 1e-18) {
    throw new CalibrationError('The points have the same GPS position: copy each one from its own spot.');
  }
  return {
    toLatLng: (x, y) => ({ lat: a * x + b * y + c, lng: d * x + e * y + f }),
    // The inverse of the 2×2 part, then the offsets
    toPixel: (la, ln) => {
      const u = la - c;
      const v = ln - f;
      return { x: (e * u - b * v) / det, y: (a * v - d * u) / det };
    },
  };
}

/** Distance in metres between two GPS points (haversine). */
export function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLng = (lng2 - lng1) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}

/** How far each point lands from where it was clicked, in metres, once the fit is made. */
export function residualsMeters(points: CalibrationPoint[], transform: MapTransform): number[] {
  return points.map((p) => {
    const fitted = transform.toLatLng(p.x, p.y);
    return distanceMeters(p.lat, p.lng, fitted.lat, fitted.lng);
  });
}

/** A circle of `meters` around a GPS point, in image pixels there (the scale differs across an illustrated map). */
export function metersToPixels(transform: MapTransform, lat: number, lng: number, meters: number): number {
  const center = transform.toPixel(lat, lng);
  const north = transform.toPixel(lat + meters / METERS_PER_DEGREE, lng);
  const east = transform.toPixel(lat, lng + meters / (METERS_PER_DEGREE * Math.cos((lat * Math.PI) / 180)));
  return (Math.hypot(north.x - center.x, north.y - center.y) + Math.hypot(east.x - center.x, east.y - center.y)) / 2;
}

/** "43.9505, 28.6365" as copied from Google Maps (also "43.9505 28.6365" or with a degree sign). Null if it isn't. */
export function parseLatLng(text: string): { lat: number; lng: number } | null {
  const m = /^\s*(-?\d+(?:\.\d+)?)°?\s*[,;\s]\s*(-?\d+(?:\.\d+)?)°?\s*$/.exec(text);
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}
