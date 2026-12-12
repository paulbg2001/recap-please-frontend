// Time, place and length of a video (MOV from iPhone, MP4 from Android), read from its metadata boxes.
// exifr only reads photos. We read the box headers and the "moov" box (a few hundred KB), never the video itself.

export type VideoMeta = {
  takenAt: string | null;   // festival-local "2026-07-08T23:41:05"
  offset: string | null;    // "+03:00"
  lat: number | null;
  lng: number | null;
  durationSeconds: number | null;
};

/** The festival's time zone: Android videos store UTC only. */
export const FESTIVAL_ZONE = 'Europe/Bucharest';
/** A moov box bigger than this is a broken file, not a festival clip. */
const MAX_MOOV_BYTES = 32 * 1024 * 1024;
/** Seconds between 1904-01-01 (QuickTime's epoch) and 1970-01-01. */
const QUICKTIME_EPOCH = 2_082_844_800;

const pad = (n: number) => String(n).padStart(2, '0');

/** "+43.9505+028.6365+004.000/" (ISO 6709, iPhone and Android) → coordinates. */
export function parseIso6709(value: string | null | undefined): { lat: number; lng: number } | null {
  const m = /^([+-]\d+(?:\.\d+)?)([+-]\d+(?:\.\d+)?)/.exec(value?.trim() ?? '');
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}

/** "2026-07-08T23:41:05+0300" (iPhone's creationdate, local time with its zone) → local time and offset. */
export function parseQuickTimeDate(value: string | null | undefined): { takenAt: string; offset: string | null } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(?:([+-])(\d{2}):?(\d{2})|Z)?/.exec(value?.trim() ?? '');
  if (!m) return null;
  const [, y, mo, d, h, mi, s, sign, oh, om] = m;
  return { takenAt: `${y}-${mo}-${d}T${h}:${mi}:${s}`, offset: sign ? `${sign}${oh}:${om}` : value?.trim().endsWith('Z') ? '+00:00' : null };
}

/** A UTC instant → the festival's local time and offset, like a phone set to Romanian time would write it. */
export function utcToZone(epochMs: number, zone = FESTIVAL_ZONE): { takenAt: string; offset: string } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
    }).formatToParts(new Date(epochMs)).map((p) => [p.type, p.value]),
  );
  const local = `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}`;
  const minutes = Math.round((Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second) - epochMs) / 60000);
  const sign = minutes < 0 ? '-' : '+';
  return { takenAt: local, offset: `${sign}${pad(Math.floor(Math.abs(minutes) / 60))}:${pad(Math.abs(minutes) % 60)}` };
}

type Box = { type: string; start: number; end: number };

const fourcc = (v: DataView, at: number) =>
  String.fromCharCode(v.getUint8(at), v.getUint8(at + 1), v.getUint8(at + 2), v.getUint8(at + 3));

/** The boxes directly inside [start, end) of a buffer: their type and content range. */
function* boxes(v: DataView, start: number, end: number): Generator<Box> {
  let pos = start;
  while (pos + 8 <= end) {
    let size = v.getUint32(pos);
    let header = 8;
    if (size === 1 && pos + 16 <= end) {
      size = Number(v.getBigUint64(pos + 8));
      header = 16;
    } else if (size === 0) {
      size = end - pos;
    }
    if (size < header || pos + size > end) return;
    yield { type: fourcc(v, pos + 4), start: pos + header, end: pos + size };
    pos += size;
  }
}

const child = (v: DataView, box: Box, type: string) => [...boxes(v, box.start, box.end)].find((b) => b.type === type);
const text = (v: DataView, start: number, end: number) =>
  new TextDecoder().decode(new Uint8Array(v.buffer, v.byteOffset + start, Math.max(0, end - start))).replace(/\0+$/, '');

/** Apple's moov/meta: keys ("com.apple.quicktime.creationdate"…) and their values in ilst. */
function appleKeys(v: DataView, meta: Box): Record<string, string> {
  // QuickTime's meta has no version/flags before its children; ISO's has 4 bytes
  const first = meta.start + 4 <= meta.end ? fourcc(v, meta.start + 4) : '';
  const inner: Box = ['hdlr', 'keys', 'ilst'].includes(first) ? meta : { ...meta, start: meta.start + 4 };
  const keysBox = child(v, inner, 'keys');
  const ilst = child(v, inner, 'ilst');
  if (!keysBox || !ilst) return {};

  const names: string[] = [];
  let pos = keysBox.start + 8;   // version/flags, entry count
  while (pos + 8 <= keysBox.end) {
    const size = v.getUint32(pos);
    if (size < 8) break;
    names.push(text(v, pos + 8, pos + size));
    pos += size;
  }
  const out: Record<string, string> = {};
  for (const item of boxes(v, ilst.start, ilst.end)) {
    const index = v.getUint32(item.start - 4) - 1;   // the item's type is its 1-based key index
    const data = child(v, item, 'data');
    if (names[index] && data) out[names[index]] = text(v, data.start + 8, data.end);   // type, locale
  }
  return out;
}

/** Reads the moov box of a MOV/MP4 file. Never throws: missing pieces are null. */
export function parseMoov(v: DataView): VideoMeta {
  const meta: VideoMeta = { takenAt: null, offset: null, lat: null, lng: null, durationSeconds: null };
  const root: Box = { type: 'moov', start: 0, end: v.byteLength };

  const mvhd = child(v, root, 'mvhd');
  let createdUtc: number | null = null;
  if (mvhd) {
    const version = v.getUint8(mvhd.start);
    const created = version === 1 ? Number(v.getBigUint64(mvhd.start + 4)) : v.getUint32(mvhd.start + 4);
    const scale = v.getUint32(mvhd.start + (version === 1 ? 20 : 12));
    const duration = version === 1 ? Number(v.getBigUint64(mvhd.start + 24)) : v.getUint32(mvhd.start + 16);
    if (scale > 0) meta.durationSeconds = Math.round(duration / scale);
    // Before 2001 means the camera never set its clock
    if (created > QUICKTIME_EPOCH + 978_307_200) createdUtc = (created - QUICKTIME_EPOCH) * 1000;
  }

  // iPhone keeps its keys in moov/meta; some writers put the same meta inside moov/udta
  const udta = child(v, root, 'udta');
  const appleMeta = child(v, root, 'meta') ?? (udta && child(v, udta, 'meta'));
  const apple = appleMeta ? appleKeys(v, appleMeta) : {};
  const local = parseQuickTimeDate(apple['com.apple.quicktime.creationdate']);
  if (local) Object.assign(meta, local);
  else if (createdUtc != null) Object.assign(meta, utcToZone(createdUtc));

  let place = parseIso6709(apple['com.apple.quicktime.location.ISO6709']);
  if (!place && udta) {
    const inUdta = [...boxes(v, udta.start, udta.end)];
    // Android: ©xyz, a 2-byte length and a 2-byte language before the text
    const xyz = inUdta.find((b) => b.type === '©xyz');
    if (xyz) place = parseIso6709(text(v, xyz.start + 4, xyz.end));
    const loci = inUdta.find((b) => b.type === 'loci');
    if (!place && loci) place = parseLoci(v, loci);
  }
  if (place) Object.assign(meta, place);
  return meta;
}

/** 3GPP location (some Android phones): version, language, a name, role, then longitude and latitude in 16.16. */
function parseLoci(v: DataView, loci: Box): { lat: number; lng: number } | null {
  let pos = loci.start + 6;   // version/flags, language
  while (pos < loci.end && v.getUint8(pos) !== 0) pos++;   // place name, null-terminated
  pos += 2;   // terminator, role
  if (pos + 8 > loci.end) return null;
  const lng = v.getInt32(pos) / 65536;
  const lat = v.getInt32(pos + 4) / 65536;
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat: Math.round(lat * 1e5) / 1e5, lng: Math.round(lng * 1e5) / 1e5 } : null;
}

/** Finds the top-level moov box by reading only box headers, then reads just that box. */
export async function readVideoMeta(file: Blob): Promise<VideoMeta | null> {
  let pos = 0;
  for (let i = 0; i < 64 && pos + 8 <= file.size; i++) {
    const head = new DataView(await file.slice(pos, pos + 16).arrayBuffer());
    let size = head.getUint32(0);
    let header = 8;
    if (size === 1) {
      size = Number(head.getBigUint64(8));
      header = 16;
    } else if (size === 0) {
      size = file.size - pos;
    }
    if (size < header) return null;
    if (fourcc(head, 4) === 'moov') {
      if (size > MAX_MOOV_BYTES) return null;
      return parseMoov(new DataView(await file.slice(pos + header, pos + size).arrayBuffer()));
    }
    pos += size;
  }
  return null;
}
