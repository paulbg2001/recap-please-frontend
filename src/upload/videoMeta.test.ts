import { describe, expect, it } from 'vitest';
import { parseIso6709, parseMoov, parseQuickTimeDate, readVideoMeta, utcToZone } from './videoMeta';

// Minimal box writer, so the tests build the moov an iPhone or an Android phone would write
const enc = new TextEncoder();
const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const box = (type: string | number[], ...content: number[][]): number[] => {
  const body = content.flat();
  const t = typeof type === 'string' ? [...type].map((c) => c.charCodeAt(0)) : type;
  return [...u32(8 + body.length), ...t, ...body];
};
const str = (s: string) => [...enc.encode(s)];

/** 1904-based seconds of a UTC date. */
const qt = (iso: string) => Date.parse(iso) / 1000 + 2_082_844_800;
const mvhd = (createdUtc: string, seconds: number) =>
  box('mvhd', [0, 0, 0, 0], u32(qt(createdUtc)), u32(qt(createdUtc)), u32(600), u32(seconds * 600), new Array(80).fill(0));

const appleMeta = (pairs: [string, string][]) => box('meta',
  box('hdlr', new Array(25).fill(0)),
  box('keys', [0, 0, 0, 0], u32(pairs.length), ...pairs.map(([k]) => box('mdta', str(k)))),
  box('ilst', ...pairs.map(([, value], i) => box(u32(i + 1), box('data', u32(1), u32(0), str(value))))));

const view = (bytes: number[]) => new DataView(new Uint8Array(bytes).buffer);

describe('parsers', () => {
  it('reads ISO 6709 coordinates', () => {
    expect(parseIso6709('+43.9505+028.6365+004.000/')).toEqual({ lat: 43.9505, lng: 28.6365 });
    expect(parseIso6709('-33.8688+151.2093/')).toEqual({ lat: -33.8688, lng: 151.2093 });
    expect(parseIso6709('')).toBeNull();
    expect(parseIso6709('+95.0+10.0/')).toBeNull();
  });

  it("reads the iPhone's local creation date with its zone", () => {
    expect(parseQuickTimeDate('2026-07-08T23:41:05+0300')).toEqual({ takenAt: '2026-07-08T23:41:05', offset: '+03:00' });
    expect(parseQuickTimeDate('2026-07-08T20:41:05Z')).toEqual({ takenAt: '2026-07-08T20:41:05', offset: '+00:00' });
    expect(parseQuickTimeDate('nope')).toBeNull();
  });

  it('turns UTC into festival time, summer and winter', () => {
    expect(utcToZone(Date.parse('2026-07-08T20:41:05Z'))).toEqual({ takenAt: '2026-07-08T23:41:05', offset: '+03:00' });
    expect(utcToZone(Date.parse('2026-12-12T10:00:00Z'))).toEqual({ takenAt: '2026-12-12T12:00:00', offset: '+02:00' });
  });
});

describe('parseMoov', () => {
  it('reads an iPhone MOV: local date, place and length', () => {
    const moov = [
      ...mvhd('2026-07-08T20:41:05Z', 42),
      ...appleMeta([
        ['com.apple.quicktime.location.ISO6709', '+43.9505+028.6365+004.000/'],
        ['com.apple.quicktime.creationdate', '2026-07-08T23:41:05+0300'],
      ]),
    ];
    expect(parseMoov(view(moov))).toEqual({ takenAt: '2026-07-08T23:41:05', offset: '+03:00', lat: 43.9505, lng: 28.6365, durationSeconds: 42 });
  });

  it('reads an Android MP4: UTC creation time and ©xyz', () => {
    const xyz = box([0xa9, 0x78, 0x79, 0x7a], [0, 18, 0x15, 0xc7], str('+43.9483+028.6385/'));
    const moov = [...mvhd('2026-07-09T19:10:00Z', 95), ...box('udta', xyz)];
    expect(parseMoov(view(moov))).toEqual({ takenAt: '2026-07-09T22:10:00', offset: '+03:00', lat: 43.9483, lng: 28.6385, durationSeconds: 95 });
  });

  it('leaves out what is missing', () => {
    expect(parseMoov(view(mvhd('1904-01-01T00:00:00Z', 5)))).toEqual({ takenAt: null, offset: null, lat: null, lng: null, durationSeconds: 5 });
  });
});

describe('readVideoMeta', () => {
  it('finds moov after the video data, reading only headers', async () => {
    const file = new Blob([new Uint8Array([
      ...box('ftyp', str('qt  '), u32(0)),
      ...box('mdat', new Array(4096).fill(7)),
      ...box('moov', mvhd('2026-07-08T20:41:05Z', 12)),
    ])]);
    expect(await readVideoMeta(file)).toMatchObject({ takenAt: '2026-07-08T23:41:05', durationSeconds: 12 });
  });

  it('gives up on a file that is not a video', async () => {
    expect(await readVideoMeta(new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16])]))).toBeNull();
  });
});
