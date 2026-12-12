import { useEffect, useState } from 'react';

export type Position = { lat: number; lng: number; accuracy: number };

const OPTIONS: PositionOptions = { enableHighAccuracy: true, timeout: 10_000 };

const toPosition = ({ coords }: GeolocationPosition): Position => ({ lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy });

/** A fresh fix for a check-in. Rejects with a GeolocationPositionError (code 1: not allowed). */
export function locate(): Promise<Position> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('No geolocation'));
    navigator.geolocation.getCurrentPosition((p) => resolve(toPosition(p)), reject, OPTIONS);
  });
}

/** The "You" dot: only when the fan has already allowed location, so opening the screen never prompts. */
export function useGrantedPosition(): [Position | null, (position: Position) => void] {
  const [position, setPosition] = useState<Position | null>(null);

  useEffect(() => {
    let watch: number | null = null;
    let gone = false;
    navigator.permissions?.query({ name: 'geolocation' }).then(
      (status) => {
        if (gone || status.state !== 'granted') return;
        watch = navigator.geolocation.watchPosition((p) => setPosition(toPosition(p)), () => {}, OPTIONS);
      },
      () => { /* no dot */ },
    );
    return () => {
      gone = true;
      if (watch !== null) navigator.geolocation.clearWatch(watch);
    };
  }, []);

  return [position, setPosition];
}
