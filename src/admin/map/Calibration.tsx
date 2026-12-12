// The calibration wizard: click a landmark on the map, paste its coordinates from Google Maps, repeat. Each point's
// error in metres says whether it fits; the places preview on the map with the draft calibration.
import { parseLatLng } from '../../map/mapTransform';
import { useMapView } from '../../map/mapView';
import { AdminButton, TextInput } from '../ui/components';
import { GOOD_METERS, MAX_POINTS, MIN_POINTS, OK_METERS, tone, type DraftPoint } from './calibrationRules';

type Props = {
  points: DraftPoint[];
  residuals: number[] | null;
  fitError: string | null;
  busy: boolean;
  error: string | null;
  onChange: (points: DraftPoint[]) => void;
  onSave: () => void;
  onCancel: () => void;
};

export function CalibrationPanel({ points, residuals, fitError, busy, error, onChange, onSave, onCancel }: Props) {
  const complete = points.every((p) => parseLatLng(p.text));
  const anyBad = residuals?.some((m) => tone(m) === 'bad') ?? false;
  const canSave = points.length >= MIN_POINTS && complete && !fitError && !anyBad;

  return (
    <div className="flex flex-col gap-4">
      <p className="admin-kicker">Calibrate the map</p>
      <ol className="flex list-decimal flex-col gap-1 pl-5 text-[.9em] text-mute">
        <li>Click a spot you can find on Google Maps too: an entrance, a stage, the corner of an alley.</li>
        <li>On Google Maps, right-click that same spot and copy its coordinates, then paste them here.</li>
        <li>Do it for {MIN_POINTS}–{MAX_POINTS} spots, as far apart as you can: the corners and the middle.</li>
      </ol>

      {!points.length && <p className="rounded-xl bg-sheet p-3 text-[.9em]">Click the first spot on the map.</p>}

      <ul className="flex flex-col gap-2">
        {points.map((p, i) => {
          const parsed = parseLatLng(p.text);
          const m = residuals?.[i];
          return (
            <li key={i} className="admin-calib-row">
              <span className="admin-calib-n">{i + 1}</span>
              <TextInput value={p.text} placeholder="43.9505, 28.6365" aria-label={`Coordinates of point ${i + 1}`}
                autoFocus={i === points.length - 1 && !p.text}
                onChange={(e) => onChange(points.map((q, j) => (j === i ? { ...q, text: e.target.value } : q)))} />
              <span className={`admin-calib-err ${m != null ? tone(m) : ''}`}>
                {p.text && !parsed ? 'not coordinates' : m != null ? `${Math.round(m)} m` : '—'}
              </span>
              <button type="button" className="admin-icon-btn" aria-label={`Remove point ${i + 1}`}
                onClick={() => onChange(points.filter((_, j) => j !== i))}>×</button>
            </li>
          );
        })}
      </ul>

      {fitError && points.length >= 3 && <p className="admin-field-error">{fitError}</p>}
      {anyBad && <p className="admin-field-error">A point is off by more than {OK_METERS} m: check its coordinates or click it again.</p>}
      {error && <p className="admin-field-error" role="alert">{error}</p>}
      <p className="text-[.8em] text-mute">Green under {GOOD_METERS} m, yellow under {OK_METERS} m. The places on the map move with every point: if a stage lands in the sea, a point is wrong.</p>

      <div className="flex flex-wrap gap-2">
        <AdminButton busy={busy} disabled={!canSave} onClick={onSave}>Save calibration</AdminButton>
        <AdminButton variant="secondary" onClick={onCancel} disabled={busy}>Cancel</AdminButton>
      </div>
      {points.length > 0 && points.length < MIN_POINTS && (
        <p className="text-[.85em] text-mute">{MIN_POINTS - points.length} more to go.</p>
      )}
    </div>
  );
}

/** The calibration points on the map: numbered, colored by their error. */
export function CalibrationLayer({ points, residuals }: { points: DraftPoint[]; residuals: number[] | null }) {
  const { scale } = useMapView();
  const s = (n: number) => n / scale;
  return (
    <g pointerEvents="none">
      {points.map((p, i) => {
        const m = residuals?.[i];
        const color = m == null ? '#fff' : tone(m) === 'good' ? 'var(--color-green)' : tone(m) === 'ok' ? '#ffd36e' : '#ff8a8a';
        return (
          <g key={i} transform={`translate(${p.x} ${p.y})`}>
            <line x1={s(-12)} x2={s(12)} stroke={color} strokeWidth={2} vectorEffect="non-scaling-stroke" />
            <line y1={s(-12)} y2={s(12)} stroke={color} strokeWidth={2} vectorEffect="non-scaling-stroke" />
            <circle r={s(11)} cy={s(-22)} fill="#000" stroke={color} strokeWidth={2} vectorEffect="non-scaling-stroke" />
            <text y={s(-18)} textAnchor="middle" fontSize={s(12)} fontWeight={800} fill={color}>{i + 1}</text>
          </g>
        );
      })}
    </g>
  );
}
