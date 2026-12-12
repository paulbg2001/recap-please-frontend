// The activations as pins on the festival map (M3's view): "+30", a tick when done today, dimmed when closed.
import { useMemo } from 'react';
import { FestivalMapView } from '../map/FestivalMapView';
import { fromCalibration } from '../map/mapTransform';
import { useMapView } from '../map/mapView';
import type { FestivalMap, Stage, Wallet } from '../types';
import { doneToday, isOpen, type LatLng } from './rules';

export type MapFocus = LatLng & { key: number };

type Props = {
  map: FestivalMap;
  places: Stage[];
  wallet: Wallet | null;
  now: Date;
  me: LatLng | null;
  focus: MapFocus | null;
  onPick: (place: Stage) => void;
};

export function TokensMap({ map, places, wallet, now, me, focus, onPick }: Props) {
  const transform = useMemo(() => {
    try {
      return fromCalibration(map.calibration, map.width, map.height);
    } catch {
      return null;   // not calibrated: the list below still works
    }
  }, [map]);

  if (!map.imageUrl || !transform) return <p className="tk-nomap">The map isn't ready yet. Pick a stop from the list.</p>;

  return (
    <FestivalMapView src={map.imageUrl} width={map.width} height={map.height} className="tk-map"
      focus={focus && { ...transform.toPixel(focus.lat, focus.lng), key: focus.key }}>
      {places.map((place) => (
        <Pin key={place.id} place={place} at={transform.toPixel(place.lat, place.lng)}
          done={doneToday(wallet, place.id, now)} closed={!isOpen(place, now)} onPick={() => onPick(place)} />
      ))}
      {me && <Me at={transform.toPixel(me.lat, me.lng)} />}
    </FestivalMapView>
  );
}

type PinProps = { place: Stage; at: { x: number; y: number }; done: boolean; closed: boolean; onPick: () => void };

function Pin({ place, at, done, closed, onPick }: PinProps) {
  const { scale } = useMapView();
  return (
    <g className={`tk-pin ${done ? 'done' : ''}`} data-map-interactive role="button" tabIndex={0}
      aria-label={`${place.name}, ${place.tokens} tokens${done ? ', done today' : ''}${closed ? ', closed' : ''}`}
      // Drawn in screen pixels, so the pin keeps its size at any zoom
      transform={`translate(${at.x} ${at.y}) scale(${1 / scale})`} opacity={closed ? .45 : 1}
      onClick={onPick} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onPick()}>
      <rect x={-26} y={-14} width={52} height={28} rx={14} />
      <text y={4} textAnchor="middle">{done ? '✓ ' : ''}+{place.tokens}</text>
      {closed && <text className="tk-pin-hours" y={28} textAnchor="middle">{place.opensAt}</text>}
    </g>
  );
}

function Me({ at }: { at: { x: number; y: number } }) {
  const { scale } = useMapView();
  return (
    <g className="tk-me" pointerEvents="none" transform={`translate(${at.x} ${at.y}) scale(${1 / scale})`}>
      <circle r={8} />
      <text y={22} textAnchor="middle">You</text>
    </g>
  );
}
