// Between loading and the story (C3): photos with no GPS taken while several sets were playing. One tap each.
import { useState } from 'react';
import { formatClock } from '../lib/format';
import type { PhotoMatch, PhotoPoint, Shot } from '../types';
import { Button } from '../ui/Button';
import { Display } from '../ui/Display';
import { Kicker } from '../ui/Kicker';

type AmbiguousProps = {
  /** At most a handful: the rest are left out of the recap. */
  questions: PhotoMatch[];
  points: PhotoPoint[];
  shots: Shot[];
  /** photoId → slotId for the answered photos; skipped ones are not in it. */
  onDone: (choices: Record<string, number>) => void;
};

export function Ambiguous({ questions, points, shots, onDone }: AmbiguousProps) {
  const [index, setIndex] = useState(0);
  const [choices, setChoices] = useState<Record<string, number>>({});

  const question = questions[index];
  const shot = shots.find((s) => s.id === question.photoId);
  const takenAt = points.find((p) => p.id === question.photoId)?.takenAt;
  const sideways = shot ? shot.rotate % 180 !== 0 : false;

  const answer = (slotId: number | null) => {
    const next = slotId == null ? choices : { ...choices, [question.photoId]: slotId };
    setChoices(next);
    if (index + 1 < questions.length) setIndex(index + 1);
    else onDone(next);
  };

  return (
    <section className="absolute inset-0 z-[2] flex flex-col px-[7cqw] pb-[6cqh] pt-[10cqh]">
      <Kicker>{questions.length > 1 ? `${index + 1} of ${questions.length} · ` : ''}needs you</Kicker>
      <Display as="h2" className="mt-[1.5cqh] text-[14cqw] leading-[.95]">
        Who were you <span className="text-green">watching?</span>
      </Display>

      <div className="mx-auto mt-[3cqh] w-[40cqw] rotate-[-4deg] rounded-[1cqw] bg-ink p-[1.6cqw] pb-[6cqw] shadow-[0_20px_40px_#000c]">
        <div className="relative aspect-[4/5] overflow-hidden rounded-[.6cqw] bg-surface">
          {shot?.url && (
            <img
              src={shot.bigUrl ?? shot.url}
              alt=""
              className="absolute left-1/2 top-1/2 max-w-none object-cover"
              style={{
                width: sideways && !shot.bigUrl ? '125%' : '100%',
                height: sideways && !shot.bigUrl ? '80%' : '100%',
                transform: `translate(-50%, -50%) rotate(${shot.bigUrl ? 0 : shot.rotate}deg)`,
              }}
            />
          )}
        </div>
        {takenAt && <p className="mt-[1cqw] text-[3cqw] font-bold text-black">{formatClock(takenAt)}</p>}
      </div>

      <div className="mt-auto flex flex-col gap-[2cqh]">
        {question.candidates.slice(0, 3).map((slot) => (
          <Button key={slot.id} variant="glass" className="w-full truncate" onClick={() => answer(slot.id)}>
            {slot.artist} · {slot.stage.replace(/ Stage$/, '')} {formatClock(slot.startsAt)}
          </Button>
        ))}
        <button type="button" className="linkbtn mx-auto" onClick={() => answer(null)}>Skip this photo</button>
      </div>
    </section>
  );
}
