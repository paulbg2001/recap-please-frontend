// Temporary end of the C1 flow, until C3 plugs in the story: what was read from each photo, to check on a real phone
// (time, GPS, upright thumbnails). Delete with C3.
import type { PhotoPoint, Shot } from '../types';
import type { TimingReport } from './timing';

type ShotsCheckProps = { points: PhotoPoint[]; shots: Shot[]; timing: TimingReport | null; onRestart: () => void };

const ms = (value: number | null) => (value == null ? '—' : value >= 1000 ? `${(value / 1000).toFixed(1)} s` : `${value} ms`);

export function ShotsCheck({ points, shots, timing, onRestart }: ShotsCheckProps) {
  const withTime = points.filter((p) => p.takenAt).length;
  const withGps = points.filter((p) => p.lat != null).length;

  return (
    <section className="absolute inset-0 flex flex-col gap-[2cqh] overflow-y-auto px-[5cqw] py-[5cqh]">
      <p className="text-[3.4cqw] font-extrabold uppercase tracking-[.14em] text-mute">C1 check</p>
      <p className="text-[3.8cqw] font-semibold text-ink">
        {points.length} photos · <b className="text-green">{withTime}</b> with time · <b className="text-green">{withGps}</b> with GPS
      </p>
      {timing && (
        <dl className="grid grid-cols-2 gap-x-[4cqw] gap-y-[1cqh] rounded-[4cqw] bg-surface p-[4cqw] text-[3.2cqw]">
          <dt className="text-mute">Tap → photos handed over</dt><dd className="font-bold text-ink">{ms(timing.tapToFilesMs)}</dd>
          <dt className="text-mute">→ first photo read</dt><dd className="font-bold text-ink">{ms(timing.filesToFirstTileMs)}</dd>
          <dt className="text-mute">→ all photos read</dt><dd className="font-bold text-green">{ms(timing.filesToAllReadMs)}</dd>
          <dt className="text-mute">→ story</dt><dd className="font-bold text-green">{ms(timing.filesToStoryMs)}</dd>
          <dt className="text-mute">EXIF thumbnails</dt><dd className="font-bold text-ink">{timing.exifThumbnails} / {timing.photos}</dd>
          <dt className="text-mute">Videos</dt><dd className="font-bold text-ink">{timing.videos}</dd>
          <dt className="text-mute">Types · avg size</dt><dd className="font-bold text-ink">{timing.types} · {timing.avgSizeKb} KB</dd>
        </dl>
      )}
      <div className="grid grid-cols-3 gap-[2cqw]">
        {shots.map((shot, i) => {
          const point = points[i];
          const sideways = shot.rotate % 180 !== 0;
          return (
            <figure key={shot.id} className="flex flex-col gap-[1cqw]">
              <div className="relative aspect-[3/4] overflow-hidden rounded-[2cqw] bg-surface">
                {shot.url && (
                  <img
                    src={shot.bigUrl ?? shot.url}
                    alt=""
                    className="absolute left-1/2 top-1/2 max-w-none object-cover"
                    style={{
                      width: sideways && !shot.bigUrl ? '133.4%' : '100%',
                      height: sideways && !shot.bigUrl ? '75%' : '100%',
                      transform: `translate(-50%, -50%) rotate(${shot.bigUrl ? 0 : shot.rotate}deg)`,
                    }}
                  />
                )}
              </div>
              <figcaption className="text-[2.6cqw] leading-tight text-mute">
                {point?.takenAt?.replace('T', ' ') ?? 'no time'}
                <br />
                {point?.lat != null ? `${point.lat.toFixed(4)}, ${point.lng?.toFixed(4)}` : 'no GPS'}
                {point?.offset ? ` · ${point.offset}` : ''}
                {point?.durationSeconds != null ? ` · ▶ ${point.durationSeconds}s` : ''}
              </figcaption>
            </figure>
          );
        })}
      </div>
      <button type="button" className="mt-[2cqh] h-[13cqw] shrink-0 rounded-full bg-green text-[3.6cqw] font-extrabold uppercase tracking-[.06em] text-black" onClick={onRestart}>
        Again
      </button>
    </section>
  );
}
