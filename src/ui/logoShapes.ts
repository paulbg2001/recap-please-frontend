// What the dots of the BP logo can form. Each shape is drawn once, small, and read back as a grid of dots.

/** Positions from 0 to 1 of the logo's box; color: an index in INKS. */
export type Dot = { x: number; y: number; color: number };
export type Shape = { dots: Dot[]; /** Distance between two dots, as a share of the box's height. */ pitch: number };
type Rgb = readonly [number, number, number];

/** Ink, green, pink: the only colours shapes are drawn with. */
export const INKS: readonly Rgb[] = [[244, 244, 239], [0, 255, 0], [255, 79, 216]];
const css = (i: number) => `rgb(${INKS[i].join(',')})`;

const H = 120;
/** Room around the shape: the dots fly outside it. */
const PAD = .14;

export function nearestInk(r: number, g: number, b: number): number {
  const distance = (ink: Rgb) => (ink[0] - r) ** 2 + (ink[1] - g) ** 2 + (ink[2] - b) ** 2;
  return INKS.reduce((best, ink, i) => (distance(ink) < distance(INKS[best]) ? i : best), 0);
}

/** The finest grid that needs no more than `max` dots. Left to right, so that shapes melt into each other sideways. */
export function toDots({ data, width, height }: Pick<ImageData, 'data' | 'width' | 'height'>, max: number): Shape {
  for (let pitch = 2; pitch < height; pitch += .25) {
    const dots: Dot[] = [];
    for (let x = pitch / 2; x < width; x += pitch) {
      for (let y = pitch / 2; y < height; y += pitch) {
        const i = (Math.floor(y) * width + Math.floor(x)) * 4;
        if (data[i + 3] > 127) dots.push({ x: x / width, y: y / height, color: nearestInk(data[i], data[i + 1], data[i + 2]) });
      }
    }
    if (dots.length <= max) return { dots, pitch: pitch / height };
  }
  return { dots: [], pitch: 1 };
}

type Draw = (ctx: CanvasRenderingContext2D, width: number) => void;

/** Words side by side, each in its ink, as large as the box allows. */
const word = (...parts: [string, number][]): Draw => (ctx, width) => {
  ctx.font = '100px Anton, Impact, sans-serif';
  const whole = ctx.measureText(parts.map(([text]) => text).join(''));
  const tall = whole.actualBoundingBoxAscent;
  const scale = Math.min((width - 2 * PAD * H) / whole.width, (H * (1 - 2 * PAD)) / tall);
  ctx.translate(PAD * H, H / 2 + (tall * scale) / 2);
  ctx.scale(scale, scale);
  let x = 0;
  for (const [text, ink] of parts) {
    ctx.fillStyle = css(ink);
    ctx.fillText(text, x, 0);
    x += ctx.measureText(text).width;
  }
};

/** The sun going into the sea, with a palm tree next to it. */
const beach: Draw = (ctx) => {
  const sea = H * .68;
  ctx.fillStyle = css(2);
  ctx.beginPath();
  ctx.arc(H * .72, sea, H * .36, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = css(1);
  ctx.lineWidth = H * .055;
  for (let row = 0; row < 2; row++) {
    ctx.beginPath();
    for (let x = PAD * H; x <= H * 1.75; x += 2) ctx.lineTo(x, sea + H * (.08 + row * .13) + Math.sin(x / 7 + row * 2) * H * .025);
    ctx.stroke();
  }
  ctx.lineWidth = H * .05;
  const [top, left] = [H * .3, H * 1.42];
  ctx.beginPath();
  ctx.moveTo(H * 1.5, sea);
  ctx.quadraticCurveTo(H * 1.5, H * .5, left, top);
  ctx.stroke();
  for (const [dx, dy] of [[-.32, .08], [-.24, -.14], [.02, -.2], [.26, -.12], [.32, .1]]) {
    ctx.beginPath();
    ctx.moveTo(left, top);
    ctx.quadraticCurveTo(left + dx * H * .5, top + dy * H - H * .09, left + dx * H, top + dy * H + H * .05);
    ctx.stroke();
  }
};

const REST = word(['B', 0], ['P', 1]);
const SHOW: Draw[] = [word(['BEACH', 0]), word(['PLEASE!', 1]), beach];

/** [the logo, then what it turns into]. ratio: width / height of the box. Wait for the Anton font first. */
export function logoShapes(ratio: number, max: number): Shape[] {
  return [REST, ...SHOW].map((draw) => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(H * ratio);
    canvas.height = H;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return { dots: [], pitch: 1 };
    draw(ctx, canvas.width);
    return toDots(ctx.getImageData(0, 0, canvas.width, H), max);
  });
}
