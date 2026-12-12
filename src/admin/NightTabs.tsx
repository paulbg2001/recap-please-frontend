import type { HeatmapNight } from './heatmapNights';

/** Above the waves and the heatmap: both show the same night. Nothing to choose from a single one. */
export function NightTabs({ nights, night, onPick }: { nights: HeatmapNight[]; night: HeatmapNight; onPick: (night: string) => void }) {
  if (nights.length < 2) return null;
  return (
    <div className="admin-tabs mt-4" role="tablist" aria-label="Festival night">
      {nights.map((n) => (
        <button key={n.night} type="button" role="tab" aria-selected={n === night} className={n === night ? 'on' : ''}
          onClick={() => onPick(n.night)}>{n.night}</button>
      ))}
    </div>
  );
}
