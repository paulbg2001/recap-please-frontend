import { describe, expect, it } from 'vitest';
import { computeRecap } from '../compute';
import { DEMO_INPUT } from './demo';
import { footageFor, type Footage } from './footage';

const film: Footage = { artist: 'Yeat', stage: 'Main Stage', night: 2, src: '/360/yeat.mp4' };

describe('360° footage', () => {
  it('belongs to one artist, stage and night', () => {
    expect(footageFor({ artist: 'yeat', stage: 'Main Stage', night: 2 }, [film])).toBe(film);
    expect(footageFor({ artist: 'Yeat', stage: 'Main Stage', night: 3 }, [film])).toBeUndefined();
    expect(footageFor({ artist: 'Yeat', stage: 'Club Stage', night: 2 }, [film])).toBeUndefined();
    expect(footageFor(undefined, [film])).toBeUndefined();
  });

  it('takes the fan back to the concert that was filmed', () => {
    const usual = computeRecap(DEMO_INPUT);
    const other = usual.topArtists.find((a) => a.name !== usual.mainStage360!.artist)!;
    const data = computeRecap({ ...DEMO_INPUT, footage: [{ artist: other.name, stage: other.stage, night: other.night, src: 'x' }] });
    expect(data.mainStage360).toMatchObject({ artist: other.name, stage: other.stage, night: other.night });
  });

  it('leaves the choice alone when the fan was at none of the filmed concerts', () => {
    const data = computeRecap({ ...DEMO_INPUT, footage: [{ ...film, artist: 'Nobody' }] });
    expect(data.mainStage360).toEqual(computeRecap(DEMO_INPUT).mainStage360);
  });
});
