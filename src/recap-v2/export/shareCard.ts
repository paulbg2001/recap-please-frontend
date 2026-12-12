// The outro's cards as 1080 × 1680 PNGs, drawn on the phone to look like the ones on screen.
import { formatClock, plural } from '../../lib/format';
import { animalSvg } from '../components/animalArt';
import { shortHours } from '../components/text';
import type { Nickname, RecapData, Tier } from '../types';

export type CardKind = 'replay' | 'id' | 'song' | 'main' | 'numbers';
export type CardInput = { kind: CardKind; data: RecapData; photos: (string | null)[]; nickname?: Nickname; song: string | null };

const W = 1080;
const H = 1680;
const PAD = 66;
const INK = '#f4f4ef';
const DARK = '#050505';
const NEON = '#62ff3b';
const PINK = '#ff4fd8';
const DIM = 'rgba(244,244,239,.62)';

/** The stamp's metal, top to bottom. */
const METAL: Record<Tier, string[]> = {
  Bronze: ['#ffe3c7', '#c9793b', '#5f3113', '#f0b27e', '#84461e'],
  Silver: ['#ffffff', '#b9bfc6', '#6d737b', '#e3e7eb', '#7d848c'],
  Gold: ['#fff1b8', '#e0b13d', '#7a5510', '#f5d77d', '#8f6516'],
  Platinum: ['#ffffff', '#c9ced6', '#5d6470', '#eef1f5', '#8b929d', '#3a3f47'],
  Diamond: ['#ffffff', '#bdefff', '#3a8fb7', '#e6fbff', '#6cc4e8', '#1d4d66'],
  Legendary: ['#ffffff', '#d9ffcc', '#62ff3b', '#1f5c12', '#eaffe2', '#62ff3b', '#2a7a17'],
  Mythic: ['#ff9be8', '#b6a4ff', '#7af7e3', '#fff3a8', '#ff7ad6'],
};

type Ctx = CanvasRenderingContext2D;
type Text = { size: number; color?: string; align?: CanvasTextAlign; max?: number; display?: boolean };

function write(ctx: Ctx, text: string, x: number, y: number, { size, color = INK, align = 'left', max, display = false }: Text): void {
  // Long names get a smaller letter, not a squeezed one
  let px = size;
  const font = () => { ctx.font = display ? `${px}px Anton, Impact, sans-serif` : `700 ${px}px Geist, sans-serif`; };
  font();
  while (max && px > 20 && ctx.measureText(text).width > max) { px -= 2; font(); }
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
}

function gradient(ctx: Ctx, from: [number, number], to: [number, number], colors: string[]): CanvasGradient {
  const g = ctx.createLinearGradient(...from, ...to);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}

function glow(ctx: Ctx, x: number, y: number, radius: number, color: string, alpha: number): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 1;
}

function box(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

async function picture(src: string | null): Promise<HTMLImageElement | null> {
  if (!src) return null;
  const img = new Image();
  img.src = src;
  return img.decode().then(() => img, () => null);
}

const top = (ctx: Ctx, left: string, year: number, color: string) => {
  write(ctx, left, PAD, 110, { size: 36, color });
  write(ctx, `BP ${year}`, W - PAD, 110, { size: 36, color, align: 'right' });
};
const foot = (ctx: Ctx, color: string) => {
  write(ctx, '#RecapPlease', PAD, H - PAD, { size: 36, color });
  write(ctx, 'Costinești', W - PAD, H - PAD, { size: 36, color, align: 'right' });
};

async function replay(ctx: Ctx, { data, photos }: CardInput): Promise<void> {
  glow(ctx, 160, 200, 1100, NEON, .28);
  glow(ctx, 1000, 1200, 1000, PINK, .22);
  top(ctx, 'RECAP, PLEASE!', data.festival.year, INK);
  write(ctx, 'REPLAY,', PAD, 340, { size: 210, display: true });
  write(ctx, 'PLEASE!', PAD, 545, { size: 210, display: true, color: NEON });

  const images = await Promise.all(photos.map(picture));
  const spots = [[260, 860, -8], [540, 820, 4], [820, 870, -3]] as const;
  images.slice(0, spots.length).forEach((img, i) => {
    const [x, y, degrees] = spots[i];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((degrees * Math.PI) / 180);
    ctx.shadowColor = 'rgba(0,0,0,.6)';
    ctx.shadowBlur = 50;
    ctx.fillStyle = INK;
    ctx.fillRect(-190, -200, 380, 460);
    ctx.shadowColor = 'transparent';
    ctx.beginPath();
    ctx.rect(-166, -176, 332, 350);
    ctx.fillStyle = '#151515';
    ctx.fill();
    ctx.clip();
    if (img) {
      const scale = Math.max(332 / img.naturalWidth, 350 / img.naturalHeight);
      const [w, h] = [img.naturalWidth * scale, img.naturalHeight * scale];
      ctx.drawImage(img, -w / 2, -1 - h / 2, w, h);
    }
    ctx.restore();
  });

  const { sets, latestOut } = data.outroNumbers;
  const facts = [[shortHours(data.hoursAtStages), 'at a stage'], [String(sets), sets === 1 ? 'set caught' : 'sets caught'], [latestOut, 'last one out']];
  facts.forEach(([value, label], i) => {
    const x = PAD + i * 322;
    box(ctx, x, 1260, 304, 240, 36, 'rgba(255,255,255,.07)');
    write(ctx, value, x + 30, 1385, { size: 100, display: true, color: NEON, max: 244 });
    write(ctx, label, x + 30, 1450, { size: 36, color: DIM, max: 244 });
  });
  foot(ctx, DIM);
}

async function id(ctx: Ctx, { data, nickname }: CardInput): Promise<void> {
  const card = data.festivalId;
  if (!card || !nickname) throw new Error('No festival ID');
  ctx.fillStyle = gradient(ctx, [0, 0], [W, H], [NEON, '#c8ff9e', NEON, '#3df2a0']);
  ctx.fillRect(0, 0, W, H);
  top(ctx, 'FESTIVAL ID', data.festival.year, DARK);

  const r = 190;
  const y = 375;
  ctx.beginPath();
  ctx.arc(W / 2, y, r + 12, 0, 2 * Math.PI);
  ctx.fillStyle = gradient(ctx, [0, y - r], [0, y + r], METAL.Legendary);
  ctx.fill();
  const svg = animalSvg(nickname.animal, true).replace('<svg ', '<svg width="400" height="400" ');
  const animal = await picture(`data:image/svg+xml,${encodeURIComponent(svg)}`);
  ctx.save();
  ctx.beginPath();
  ctx.arc(W / 2, y, r, 0, 2 * Math.PI);
  ctx.fillStyle = '#010402';
  ctx.fill();
  ctx.clip();
  if (animal) ctx.drawImage(animal, W / 2 - r, y - r, r * 2, r * 2);
  ctx.restore();

  write(ctx, 'A K A', W / 2, 645, { size: 32, color: DARK, align: 'center' });
  write(ctx, nickname.name.toUpperCase(), W / 2, 805, { size: 158, display: true, color: DARK, align: 'center', max: W - PAD * 2 });
  write(ctx, nickname.from.map((s) => `${s.label} ${s.text}`).join(' + '), W / 2, 870, { size: 36, color: DARK, align: 'center', max: W - PAD * 2 });

  if (card.rank) {
    const { tier, topPercent } = card.rank;
    ctx.save();
    ctx.translate(W / 2, 1000);
    ctx.rotate((-4 * Math.PI) / 180);
    ctx.font = '130px Anton, Impact, sans-serif';
    const w = ctx.measureText(tier.toUpperCase()).width + 130;
    const metal = gradient(ctx, [0, -95], [0, 95], METAL[tier]);
    box(ctx, -w / 2, -95, w, 190, 28, metal);
    box(ctx, -w / 2 + 8, -87, w - 16, 174, 22, DARK);
    ctx.textAlign = 'center';
    ctx.fillStyle = gradient(ctx, [0, -80], [0, 40], METAL[tier]);
    ctx.fillText(tier.toUpperCase(), 0, 30);
    write(ctx, `TOP ${topPercent}% · BP ${data.festival.year}`, 0, 70, { size: 28, color: NEON, align: 'center' });
    ctx.restore();
  }

  const first = card.rank ? 1215 : 1080;
  card.stats.forEach(({ label, value, text }, i) => {
    const row = first + i * 88;
    write(ctx, label, PAD, row, { size: 40, color: DARK });
    box(ctx, 330, row - 28, 500, 26, 13, 'rgba(5,5,5,.15)');
    if (value > 0) box(ctx, 330, row - 28, Math.max(26, value * 5), 26, 13, DARK);
    write(ctx, text, W - PAD, row, { size: 40, color: DARK, align: 'right' });
  });
  foot(ctx, DARK);
}

function song(ctx: Ctx, { data, song: title }: CardInput): void {
  if (!title || !data.songGuess || !data.peak) throw new Error('No song');
  ctx.fillStyle = '#12040f';
  ctx.fillRect(0, 0, W, H);
  glow(ctx, 330, 340, 1100, '#8a1c7a', .8);
  top(ctx, 'SONG OF YOUR SUMMER', data.festival.year, INK);

  const size = W - PAD * 2;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(PAD, 170, size, size, 60);
  ctx.clip();
  const art = ctx.createConicGradient(Math.PI / 2, W / 2, 170 + size / 2);
  [NEON, DARK, PINK, NEON].forEach((color, i) => art.addColorStop(i / 3, color));
  ctx.fillStyle = art;
  ctx.fillRect(PAD, 170, size, size);
  for (let r = 270; r > 60; r -= 7) {
    ctx.beginPath();
    ctx.arc(W / 2, 170 + size / 2, r, 0, 2 * Math.PI);
    ctx.fillStyle = r % 2 ? '#0b0b0b' : '#191919';
    ctx.fill();
  }
  ctx.restore();

  write(ctx, title.toUpperCase(), PAD, 1390, { size: 210, display: true, color: PINK, max: size });
  write(ctx, [data.songGuess.artist, data.peak.stage].filter(Boolean).join(' · '), PAD, 1470, { size: 46, color: DIM, max: size });
  write(ctx, `filmed at ${formatClock(data.peak.t)} · ${plural(data.peak.count, 'clip')}`, PAD, 1530, { size: 40, color: DIM, max: size });
  foot(ctx, DIM);
}

function main(ctx: Ctx, { data }: CardInput): void {
  if (!data.mainCharacter) throw new Error('No main character');
  const { mostFilmed, favourite, favouriteFrom } = data.mainCharacter;
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, W, H);
  top(ctx, 'YOUR MAIN CHARACTER', data.festival.year, DARK);
  write(ctx, 'YOU FILMED THEM MOST', PAD, 320, { size: 40, color: DARK });
  write(ctx, mostFilmed.name.toUpperCase(), PAD, 760, { size: 430, display: true, color: DARK, max: W - PAD * 2 });
  write(ctx, plural(mostFilmed.count, 'clip'), PAD, 880, { size: 60, color: DARK });
  if (favourite && favourite.name !== mostFilmed.name) {
    const said = favouriteFrom === 'app' ? 'You said' : 'The lineup said';
    write(ctx, `${said} ${favourite.name} (${favourite.count}).`, PAD, 960, { size: 52, color: DARK, max: W - PAD * 2 });
    ctx.save();
    ctx.translate(740, 1180);
    ctx.rotate((12 * Math.PI) / 180);
    ctx.strokeStyle = PINK;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.roundRect(-210, -85, 420, 150, 28);
    ctx.stroke();
    write(ctx, 'PLOT TWIST', 0, 28, { size: 88, display: true, color: PINK, align: 'center' });
    ctx.restore();
  }
  foot(ctx, DARK);
}

/** The numbers card's rows, the same on screen and in the PNG. */
export function numberRows(d: RecapData): [string, string][] {
  return [
    ['TIME AT A STAGE', shortHours(d.hoursAtStages)],
    ['SETS CAUGHT', String(d.outroNumbers.sets)],
    ['NIGHTS OUT', String(d.outroNumbers.days)],
    ...(d.outroNumbers.outRaved !== undefined ? [['FANS YOU OUT-RAVED', `${d.outroNumbers.outRaved}%`] as [string, string]] : []),
    ...(d.twin ? [['FESTIVAL TWIN MATCH', `${Math.round(d.twin.overlap * 100)}%`] as [string, string]] : []),
    ['LAST ONE OUT', d.outroNumbers.latestOut],
  ];
}

function numbers(ctx: Ctx, { data }: CardInput): void {
  glow(ctx, 900, 200, 1200, NEON, .14);
  top(ctx, 'YOUR SUMMER IN NUMBERS', data.festival.year, INK);
  const rows = numberRows(data);
  const step = Math.min(330, 1340 / rows.length);
  rows.forEach(([label, value], i) => {
    const y = 250 + i * step;
    write(ctx, label, PAD, y, { size: 38, color: DIM });
    write(ctx, value, PAD, y + 165, { size: 165, display: true, color: NEON });
  });
  foot(ctx, DIM);
}

const DRAW = { replay, id, song, main, numbers };

export async function drawCard(input: CardInput): Promise<File> {
  // In the 2D context a missing font is silently replaced, so wait for both
  await Promise.all([document.fonts.load('100px Anton'), document.fonts.load('700 40px Geist')]);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');
  ctx.fillStyle = '#0a0a0a';
  ctx.fillRect(0, 0, W, H);
  await DRAW[input.kind](ctx, input);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('PNG export failed');
  return new File([blob], `recap-please-${input.kind}.png`, { type: 'image/png' });
}
