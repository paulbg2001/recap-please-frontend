// from prototype: storyImage, drawStoryImage
import type { Recap, Shot } from '../types';
import { photoSrc, posterFacts } from './posterFacts';

export type StoryImage = { file: File; url: string };

const W = 1080; // Instagram's story size
const H = 1920;
/** Glow colors of the three polaroids when the fan has no photo for them. */
const PLACEHOLDERS = ['#ff3df2', '#00ff00', '#ffd36e'];
/** center x, center y, tilt in degrees */
const POLAROIDS = [[290, 1010, -10], [540, 985, 4], [790, 1010, 12]] as const;

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function draw(recap: Recap, sources: (string | null)[]): Promise<Blob> {
  const [photos] = await Promise.all([
    Promise.all(sources.map((src) => (src ? loadImage(src) : null))),
    document.fonts.load('230px Anton'),
    document.fonts.load('800 40px Geist'),
  ]);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  ctx.fillStyle = '#050505';
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W / 2, -200, 0, W / 2, -200, H * .8);
  glow.addColorStop(0, '#00ff00');
  glow.addColorStop(.35, '#00a800');
  glow.addColorStop(.7, '#050505');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // the two title rows need at least 250px between them, or the comma runs into "PLEASE!"
  ctx.fillStyle = '#000';
  ctx.font = '230px Anton, Impact, sans-serif';
  ctx.fillText('REPLAY,', 80, 350);
  ctx.fillText('PLEASE!', 80, 600);
  ctx.font = '800 40px Geist, sans-serif';
  ctx.fillText(`${recap.festival.name} ${recap.festival.year} · Costinești`.toUpperCase(), 86, 670);

  POLAROIDS.forEach(([cx, cy, degrees], i) => {
    const w = 270;
    const h = 360;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((degrees * Math.PI) / 180);
    ctx.shadowColor = 'rgba(0,0,0,.6)';
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 20;
    ctx.fillStyle = '#f4f4ef';
    ctx.fillRect(-w / 2 - 16, -h / 2 - 16, w + 32, h + 80);
    ctx.shadowColor = 'transparent';
    ctx.beginPath();
    ctx.rect(-w / 2, -h / 2, w, h);
    ctx.clip();
    const photo = photos[i];
    if (photo) {
      // object-fit: cover
      const scale = Math.max(w / photo.width, h / photo.height);
      ctx.drawImage(photo, (-photo.width * scale) / 2, (-photo.height * scale) / 2, photo.width * scale, photo.height * scale);
    } else {
      const gradient = ctx.createRadialGradient(0, -60, 0, 0, -60, 220);
      gradient.addColorStop(0, PLACEHOLDERS[i]);
      gradient.addColorStop(1, '#0b0b16');
      ctx.fillStyle = gradient;
      ctx.fillRect(-w / 2, -h / 2, w, h);
    }
    ctx.restore();
  });

  posterFacts(recap).forEach(({ value, label }, i) => {
    const x = 86 + (i % 2) * 470;
    const y = 1440 + Math.floor(i / 2) * 210;
    ctx.fillStyle = '#00ff00';
    ctx.font = '150px Anton, Impact, sans-serif';
    ctx.fillText(value.toUpperCase(), x, y, 440);
    ctx.fillStyle = '#f4f4ef';
    ctx.font = '800 32px Geist, sans-serif';
    ctx.fillText(label.toUpperCase(), x + 4, y + 48);
  });

  ctx.fillStyle = '#8b9088';
  ctx.font = '800 32px Geist, sans-serif';
  ctx.fillText(recap.persona.name.toUpperCase(), 86, 1850, 560);
  ctx.textAlign = 'right';
  ctx.fillText('#REPLAYPLEASE', W - 86, 1850);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG export failed'))), 'image/png');
  });
}

let cache: { key: string; image: Promise<StoryImage> } | null = null;

/** The 1080×1920 PNG, built once per recap and set of photos, so it's ready before the tap. */
export function storyImage(recap: Recap, shots: Shot[]): Promise<StoryImage> {
  const sources = [0, 1, 2].map((i) => photoSrc(shots[i]));
  const key = [recap.id, ...sources].join('|');
  if (cache?.key === key) return cache.image;

  const previous = cache?.image;
  const image = draw(recap, sources).then((blob) => {
    void previous?.then((old) => URL.revokeObjectURL(old.url), () => {});
    return { file: new File([blob], 'replay-please.png', { type: 'image/png' }), url: URL.createObjectURL(blob) };
  });
  cache = { key, image };
  // a failed drawing is tried again next time
  image.catch(() => {
    if (cache?.image === image) cache = null;
  });
  return image;
}
