// The four numbers and the caption, shared by the poster, the story image and the share.
import { formatClock } from '../lib/format';
import type { Recap, Shot } from '../types';

export type Fact = { value: string; label: string };

/** Under half an hour we show minutes, never "0h". */
function timeAtStage(totalMinutes: number): string {
  const hours = Math.round(totalMinutes / 60);
  return hours ? `${hours}h` : `${totalMinutes}m`;
}

const setsWord = (n: number) => (n === 1 ? 'set' : 'sets');

export function posterFacts(recap: Recap): Fact[] {
  const sets = recap.concerts.length;
  return [
    { value: timeAtStage(recap.totalMinutes), label: 'at the stage' },
    { value: String(sets), label: `${setsWord(sets)} caught` },
    { value: recap.favoriteStage.replace(/\s+stage$/i, ''), label: 'home base' },
    { value: formatClock(recap.latestPhoto.at), label: 'last one out' },
  ];
}

export function caption(recap: Recap): string {
  const sets = recap.concerts.length;
  return `My ${recap.festival.name} ${recap.festival.year}: ${timeAtStage(recap.totalMinutes)} at the stage, `
    + `${sets} ${setsWord(sets)}, last one out at ${formatClock(recap.latestPhoto.at)}. #ReplayPlease #BeachPlease`;
}

/** An upright picture of the shot, if there is one: EXIF thumbnails that need rotating don't qualify. */
export function photoSrc(shot: Shot | undefined): string | null {
  if (!shot) return null;
  return shot.bigUrl ?? (shot.rotate === 0 ? shot.url : null);
}
