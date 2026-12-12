// The festival map image with an SVG on top, in the image's own pixels (M3; used by the fan screens in M5 too).
// Pan by dragging, zoom with the wheel, a pinch or the buttons. No map library: an image, an SVG and pointer events.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { MapViewContext, type ImagePoint } from './mapView';
import './map.css';

type View = { scale: number; x: number; y: number };

type Props = {
  src: string;
  width: number;
  height: number;
  /** SVG elements in image coordinates. Elements that handle their own pointer events carry data-map-interactive. */
  children?: ReactNode;
  /** A click (or tap) on the map itself, not a drag and not on an element. */
  onMapClick?: (point: ImagePoint) => void;
  /** Center the view on this point, zoomed in; a new key moves again. */
  focus?: { x: number; y: number; key: string | number } | null;
  className?: string;
  /** Crosshair while choosing a spot (adding a place, calibrating). */
  picking?: boolean;
  label?: string;
};

/** Below this much movement a press is a click, above it a drag. */
const CLICK_SLOP = 4;
const MAX_ZOOM = 8;

export function FestivalMapView({ src, width, height, children, onMapClick, focus, className = '', picking, label = 'Festival map' }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ scale: 1, x: 0, y: 0 });
  const fitScale = useRef(1);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ moved: boolean; start: { x: number; y: number }; view: View; pinch?: { distance: number; mid: { x: number; y: number } } } | null>(null);

  const clamp = useCallback((v: View): View => {
    const el = box.current;
    const min = fitScale.current * 0.8;
    const scale = Math.min(Math.max(v.scale, min), fitScale.current * MAX_ZOOM);
    if (!el) return { ...v, scale };
    // Keep at least a third of the map on screen
    const w = width * scale;
    const h = height * scale;
    const x = Math.min(Math.max(v.x, el.clientWidth / 3 - w), (el.clientWidth * 2) / 3);
    const y = Math.min(Math.max(v.y, el.clientHeight / 3 - h), (el.clientHeight * 2) / 3);
    return { scale, x, y };
  }, [width, height]);

  const fit = useCallback(() => {
    const el = box.current;
    if (!el || !el.clientWidth) return;
    const scale = Math.min(el.clientWidth / width, el.clientHeight / height);
    fitScale.current = scale;
    setView({ scale, x: (el.clientWidth - width * scale) / 2, y: (el.clientHeight - height * scale) / 2 });
  }, [width, height]);

  useLayoutEffect(() => {
    fit();
    const el = box.current;
    if (!el) return;
    // The observer also fires once right after it starts: only a real change of size fits again, or it would undo a focus
    let size = `${el.clientWidth}x${el.clientHeight}`;
    const observer = new ResizeObserver(() => {
      const now = `${el.clientWidth}x${el.clientHeight}`;
      if (now === size) return;
      size = now;
      fit();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [fit]);

  /** Zooms by `factor` keeping the screen point (sx, sy) still. */
  const zoomAt = useCallback((factor: number, sx: number, sy: number) => {
    setView((v) => {
      const scale = Math.min(Math.max(v.scale * factor, fitScale.current * 0.8), fitScale.current * MAX_ZOOM);
      const k = scale / v.scale;
      return clamp({ scale, x: sx - (sx - v.x) * k, y: sy - (sy - v.y) * k });
    });
  }, [clamp]);

  const toImage = useCallback((clientX: number, clientY: number): ImagePoint => {
    const rect = box.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return { x: (clientX - rect.left - view.x) / view.scale, y: (clientY - rect.top - view.y) / view.scale };
  }, [view]);

  // Focus: center on a point, at least twice the fitted zoom
  useEffect(() => {
    const el = box.current;
    if (!focus || !el) return;
    setView((v) => {
      const scale = Math.max(v.scale, fitScale.current * 2);
      return clamp({ scale, x: el.clientWidth / 2 - focus.x * scale, y: el.clientHeight / 2 - focus.y * scale });
    });
    // Only a new key moves the view, not the same point again
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.key]);

  // The wheel needs a non-passive listener to stop the page from scrolling
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - rect.left, e.clientY - rect.top);
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, [zoomAt]);

  const local = (e: { clientX: number; clientY: number }) => {
    const rect = box.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const pinchOf = () => {
    const [a, b] = [...pointers.current.values()];
    return { distance: Math.hypot(a.x - b.x, a.y - b.y), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as Element).closest('[data-map-interactive], [data-map-controls]')) return;
    box.current?.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, local(e));
    gesture.current = {
      moved: pointers.current.size > 1,
      start: local(e),
      view,
      pinch: pointers.current.size === 2 ? pinchOf() : undefined,
    };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId) || !gesture.current) return;
    pointers.current.set(e.pointerId, local(e));
    const g = gesture.current;
    if (pointers.current.size === 2 && g.pinch) {
      const now = pinchOf();
      const scale = Math.min(Math.max(g.view.scale * (now.distance / g.pinch.distance), fitScale.current * 0.8), fitScale.current * MAX_ZOOM);
      const k = scale / g.view.scale;
      setView(clamp({
        scale,
        x: now.mid.x - (g.pinch.mid.x - g.view.x) * k,
        y: now.mid.y - (g.pinch.mid.y - g.view.y) * k,
      }));
      g.moved = true;
      return;
    }
    const p = local(e);
    const dx = p.x - g.start.x;
    const dy = p.y - g.start.y;
    if (!g.moved && Math.hypot(dx, dy) < CLICK_SLOP) return;
    g.moved = true;
    setView(clamp({ ...g.view, x: g.view.x + dx, y: g.view.y + dy }));
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.delete(e.pointerId);
    const g = gesture.current;
    if (pointers.current.size === 0) {
      gesture.current = null;
      if (g && !g.moved && onMapClick) onMapClick(toImage(e.clientX, e.clientY));
    } else if (g) {
      // One finger left after a pinch: carry on panning from here, never a click
      const [rest] = [...pointers.current.values()];
      gesture.current = { moved: true, start: rest, view, pinch: undefined };
    }
  };

  const center = () => {
    const el = box.current;
    return el ? { x: el.clientWidth / 2, y: el.clientHeight / 2 } : { x: 0, y: 0 };
  };

  return (
    <MapViewContext.Provider value={{ toImage, scale: view.scale }}>
      <div ref={box} className={`fmap ${picking ? 'picking' : ''} ${className}`} role="application" aria-label={label}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
        <div className="fmap-layer" style={{ width, height, transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}>
          <img src={src} width={width} height={height} alt="" draggable={false} />
          <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>{children}</svg>
        </div>
        <div className="fmap-controls" data-map-controls>
          <button type="button" aria-label="Zoom in" onClick={() => { const c = center(); zoomAt(1.4, c.x, c.y); }}>+</button>
          <button type="button" aria-label="Zoom out" onClick={() => { const c = center(); zoomAt(1 / 1.4, c.x, c.y); }}>−</button>
          <button type="button" aria-label="Show the whole map" onClick={fit}>⤢</button>
        </div>
      </div>
    </MapViewContext.Provider>
  );
}
