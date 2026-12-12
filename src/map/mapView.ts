// What FestivalMapView gives the SVG elements drawn on it.
import { createContext, useContext } from 'react';

export type ImagePoint = { x: number; y: number };

export type MapViewApi = {
  /** A screen position (pointer event) → a point on the original image. */
  toImage: (clientX: number, clientY: number) => ImagePoint;
  /** Screen pixels per image pixel: divide a size by it to keep it the same on screen. */
  scale: number;
};

export const MapViewContext = createContext<MapViewApi | null>(null);

export function useMapView(): MapViewApi {
  const api = useContext(MapViewContext);
  if (!api) throw new Error('useMapView outside FestivalMapView');
  return api;
}
