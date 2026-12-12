// The geometry of the crowd waves chart: one ridge per stage, all on the same scale. Pure, tested on its own.

export type Point = { x: number; y: number };
const r = (n: number) => Math.round(n * 10) / 10;

/** Neighbouring known values together; a hidden one (null) breaks the line instead of reading as zero. */
export function runs(values: (number | null)[]): { from: number; values: number[] }[] {
  const out: { from: number; values: number[] }[] = [];
  values.forEach((v, i) => {
    if (v == null) return;
    const current = out.at(-1);
    if (current && current.from + current.values.length === i) current.values.push(v);
    else out.push({ from: i, values: [v] });
  });
  return out;
}

/** A smooth line through every point that never goes above or below its neighbours (monotone cubic). */
export function smoothLine(points: Point[]): string {
  if (!points.length) return '';
  const slope = points.slice(1).map((p, i) => (p.y - points[i].y) / (p.x - points[i].x));
  const tangent = points.map((_, i) => {
    const [before, after] = [slope[i - 1], slope[i]];
    if (before === undefined || after === undefined) return before ?? after ?? 0;
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  });
  return points.reduce((path, p, i) => {
    if (!i) return `M${r(p.x)} ${r(p.y)}`;
    const last = points[i - 1];
    const third = (p.x - last.x) / 3;
    return `${path}C${r(last.x + third)} ${r(last.y + tangent[i - 1] * third)} ${r(p.x - third)} ${r(p.y - tangent[i] * third)} ${r(p.x)} ${r(p.y)}`;
  }, '');
}

/** Where a stage was fullest; null when every hour is hidden. */
export function peakOf(values: (number | null)[]): { index: number; value: number } | null {
  let best: { index: number; value: number } | null = null;
  values.forEach((value, index) => { if (value != null && (!best || value > best.value)) best = { index, value }; });
  return best;
}
