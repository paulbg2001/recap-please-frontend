// The places as circles on the map: color by type, a pin with the tokens, the name. Drag to move, the handle to resize.
import { useRef } from 'react';
import type { PlaceInput } from '../../api';
import { useMapView } from '../../map/mapView';
import { metersToPixels, type MapTransform } from '../../map/mapTransform';
import type { StageType } from '../../types';
import { MAX_RADIUS, MIN_RADIUS } from './places';

export type LayerPlace = PlaceInput & { key: string };

const COLOR: Record<StageType, string> = { STAGE: 'var(--color-green)', ACTIVITY: 'var(--color-green-2)', SPONSOR_ZONE: 'var(--color-ink)' };

type Props = {
  places: LayerPlace[];
  transform: MapTransform;
  selected: string | null;
  /** False while choosing a spot (adding, calibrating): the circles let clicks through to the map. */
  editable: boolean;
  onSelect: (key: string) => void;
  /** While dragging: the place's new center or radius, not saved yet. */
  onPreview: (key: string, change: Partial<PlaceInput>) => void;
  /** Released: save it. */
  onCommit: (key: string) => void;
};

export function PlaceLayer({ places, transform, selected, editable, onSelect, onPreview, onCommit }: Props) {
  const { toImage, scale } = useMapView();
  const drag = useRef<{ key: string; kind: 'move' | 'resize'; moved: boolean; offset: { x: number; y: number } } | null>(null);
  const px = (n: number) => n / scale;   // a size that stays the same on screen

  const start = (e: React.PointerEvent, place: LayerPlace, kind: 'move' | 'resize') => {
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    const center = transform.toPixel(place.lat, place.lng);
    const at = toImage(e.clientX, e.clientY);
    drag.current = { key: place.key, kind, moved: false, offset: { x: at.x - center.x, y: at.y - center.y } };
  };

  const move = (e: React.PointerEvent, place: LayerPlace) => {
    const d = drag.current;
    if (!d || d.key !== place.key) return;
    const at = toImage(e.clientX, e.clientY);
    if (d.kind === 'move') {
      const center = { x: at.x - d.offset.x, y: at.y - d.offset.y };
      const now = transform.toPixel(place.lat, place.lng);
      if (!d.moved && Math.hypot(center.x - now.x, center.y - now.y) * scale < 3) return;
      d.moved = true;
      onPreview(place.key, transform.toLatLng(center.x, center.y));
    } else {
      const center = transform.toPixel(place.lat, place.lng);
      const perMeter = metersToPixels(transform, place.lat, place.lng, 1);
      const meters = Math.hypot(at.x - center.x, at.y - center.y) / perMeter;
      d.moved = true;
      onPreview(place.key, { radiusMeters: Math.round(Math.min(Math.max(meters, MIN_RADIUS), MAX_RADIUS) / 5) * 5 });
    }
  };

  const end = (place: LayerPlace) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.key !== place.key) return;
    if (d.moved) onCommit(place.key);
    else onSelect(place.key);
  };

  // The selected one on top
  const ordered = [...places].sort((a, b) => Number(a.key === selected) - Number(b.key === selected));

  return (
    <g>
      {ordered.map((place) => {
        const c = transform.toPixel(place.lat, place.lng);
        const r = metersToPixels(transform, place.lat, place.lng, place.radiusMeters);
        const color = COLOR[place.type];
        const on = place.key === selected;
        const dim = place.active === false;
        return (
          <g key={place.key} opacity={dim ? 0.45 : 1}>
            <circle data-map-interactive={editable || undefined} cx={c.x} cy={c.y} r={r} fill={color} fillOpacity={on ? 0.28 : 0.16}
              stroke={color} strokeWidth={on ? 2.5 : 1.5} strokeDasharray={place.type === 'ACTIVITY' ? '6 4' : undefined}
              vectorEffect="non-scaling-stroke" pointerEvents={editable ? undefined : 'none'} style={{ cursor: 'move' }}
              onPointerDown={(e) => start(e, place, 'move')} onPointerMove={(e) => move(e, place)}
              onPointerUp={() => end(place)} onPointerCancel={() => end(place)}>
              <title>{place.name}</title>
            </circle>
            <circle cx={c.x} cy={c.y} r={px(4)} fill={color} pointerEvents="none" />
            {place.tokens ? (
              <g pointerEvents="none" transform={`translate(${c.x} ${c.y - px(18)})`}>
                <rect x={px(-17)} y={px(-9)} width={px(34)} height={px(18)} rx={px(9)} fill="#000" stroke={color} strokeWidth={1} vectorEffect="non-scaling-stroke" />
                <text textAnchor="middle" dy={px(4)} fontSize={px(11)} fontWeight={800} fill={color}>+{place.tokens}</text>
              </g>
            ) : null}
            <text x={c.x} y={c.y + px(18)} textAnchor="middle" fontSize={px(12)} fontWeight={800} fill="#fff"
              stroke="#000" strokeWidth={px(3)} paintOrder="stroke" pointerEvents="none">{place.name || 'New place'}</text>
            {on && editable && (
              <circle data-map-interactive cx={c.x + r} cy={c.y} r={px(7)} fill="#000" stroke={color} strokeWidth={2}
                vectorEffect="non-scaling-stroke" style={{ cursor: 'ew-resize' }} aria-label="Resize"
                onPointerDown={(e) => start(e, place, 'resize')} onPointerMove={(e) => move(e, place)}
                onPointerUp={() => end(place)} onPointerCancel={() => end(place)} />
            )}
          </g>
        );
      })}
    </g>
  );
}

/** Where the organizer is right now ("I'm here"): a blue dot and the GPS accuracy around it. */
export function MeLayer({ me, transform }: { me: { lat: number; lng: number; accuracy: number }; transform: MapTransform }) {
  const { scale } = useMapView();
  const c = transform.toPixel(me.lat, me.lng);
  return (
    <g pointerEvents="none">
      <circle cx={c.x} cy={c.y} r={metersToPixels(transform, me.lat, me.lng, me.accuracy)} fill="#3b82f6" fillOpacity={0.15}
        stroke="#3b82f6" strokeOpacity={0.5} vectorEffect="non-scaling-stroke" />
      <circle cx={c.x} cy={c.y} r={7 / scale} fill="#3b82f6" stroke="#fff" strokeWidth={2} vectorEffect="non-scaling-stroke" />
    </g>
  );
}
