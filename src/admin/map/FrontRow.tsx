// The front row of a stage: the area right in front of it, a polygon clicked on the map corner by corner.
// The fan's Festival ID (slide 13) counts the clips taken inside it; a stage without one has no "Front row" stat.
import { useRef } from 'react';
import type { MapTransform } from '../../map/mapTransform';
import { useMapView } from '../../map/mapView';
import { AdminButton } from '../ui/components';
import type { LayerPlace } from './PlaceLayer';
import { MAX_CORNERS, MIN_CORNERS } from './places';

type Corners = [number, number][];

const COLOR = 'var(--color-green)';

/**
 * Every stage's front row, under the circles. editing: the key of the stage being drawn, whose corners can be dragged.
 */
export function FrontLayer({ places, transform, editing, onMoveCorner }: {
  places: LayerPlace[];
  transform: MapTransform;
  editing: string | null;
  onMoveCorner: (index: number, lat: number, lng: number) => void;
}) {
  const { toImage, scale } = useMapView();
  const dragging = useRef<number | null>(null);
  const px = (n: number) => n / scale;

  return (
    <g>
      {places.filter((p) => p.type === 'STAGE' && p.front?.length).map((place) => {
        const corners = place.front!.map(([lat, lng]) => transform.toPixel(lat, lng));
        const on = place.key === editing;
        const points = corners.map((c) => `${c.x},${c.y}`).join(' ');
        return (
          <g key={place.key} pointerEvents="none">
            {corners.length > 2
              ? <polygon points={points} fill={COLOR} fillOpacity={on ? 0.3 : 0.14} stroke={COLOR} strokeWidth={on ? 2 : 1.5}
                  strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
              : <polyline points={points} fill="none" stroke={COLOR} strokeWidth={2} strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />}
            {on && corners.map((c, i) => (
              <g key={i} pointerEvents="auto">
                <circle data-map-interactive cx={c.x} cy={c.y} r={px(8)} fill="#000" stroke={COLOR} strokeWidth={2}
                  vectorEffect="non-scaling-stroke" style={{ cursor: 'move' }} aria-label={`Corner ${i + 1}`}
                  onPointerDown={(e) => { e.stopPropagation(); (e.currentTarget as Element).setPointerCapture(e.pointerId); dragging.current = i; }}
                  onPointerMove={(e) => {
                    if (dragging.current !== i) return;
                    const at = toImage(e.clientX, e.clientY);
                    const ll = transform.toLatLng(at.x, at.y);
                    onMoveCorner(i, ll.lat, ll.lng);
                  }}
                  onPointerUp={() => { dragging.current = null; }} onPointerCancel={() => { dragging.current = null; }} />
                <text x={c.x} y={c.y + px(4)} textAnchor="middle" fontSize={px(10)} fontWeight={800} fill={COLOR} pointerEvents="none">{i + 1}</text>
              </g>
            ))}
          </g>
        );
      })}
    </g>
  );
}

/** The panel while drawing: what to do, the corners so far, save or cancel. */
export function FrontPanel({ stage, corners, busy, error, onChange, onSave, onCancel }: {
  stage: string;
  corners: Corners;
  busy: boolean;
  error: string | null;
  onChange: (corners: Corners) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  const enough = corners.length >= MIN_CORNERS;
  return (
    <div className="flex flex-col gap-4">
      <p className="admin-kicker">Front row · {stage}</p>
      <ol className="flex list-decimal flex-col gap-1 pl-5 text-[.9em] text-mute">
        <li>Click the corners of the area right in front of the stage, in order around it.</li>
        <li>Drag a corner to fix it.</li>
        <li>{MIN_CORNERS}–{MAX_CORNERS} corners. Fans with clips inside it get the “Front row” stat in their Festival ID.</li>
      </ol>

      <p className="rounded-xl bg-sheet p-3 text-[.9em]">
        {!corners.length ? 'Click the first corner on the map.'
          : enough ? `${corners.length} corners.`
          : `${corners.length} ${corners.length === 1 ? 'corner' : 'corners'}: ${MIN_CORNERS - corners.length} more to go.`}
      </p>

      {error && <p className="admin-field-error" role="alert">{error}</p>}

      <div className="flex flex-wrap gap-2">
        <AdminButton busy={busy} disabled={!enough && corners.length > 0} onClick={onSave}>
          {corners.length ? 'Save front row' : 'Save without front row'}
        </AdminButton>
        <AdminButton variant="secondary" disabled={busy || !corners.length} onClick={() => onChange(corners.slice(0, -1))}>Undo corner</AdminButton>
        <AdminButton variant="secondary" disabled={busy || !corners.length} onClick={() => onChange([])}>Clear</AdminButton>
        <AdminButton variant="secondary" disabled={busy} onClick={onCancel}>Cancel</AdminButton>
      </div>
    </div>
  );
}
