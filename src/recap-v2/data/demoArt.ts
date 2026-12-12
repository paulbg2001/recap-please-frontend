// Drawn stand-ins for the demo's clips (the prototype's .p1–.p7), as images, so that cards and the cut use them like real thumbnails.

const NEON = '#62ff3b';
const PINK = '#ff4fd8';

const rays = (cx: number, cy: number, n: number, from: number, to: number, color: string, width: number) =>
  Array.from({ length: n }, (_, i) => {
    const a = ((from + ((to - from) * i) / (n - 1)) * Math.PI) / 180;
    return `<path d="M${cx} ${cy}L${(cx + 600 * Math.cos(a)).toFixed(0)} ${(cy + 600 * Math.sin(a)).toFixed(0)}" stroke="${color}" stroke-width="${width}" opacity=".75"/>`;
  }).join('');

const glow = (id: string, color: string) => `<radialGradient id="${id}"><stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
const down = (id: string, stops: [number, string][]) =>
  `<linearGradient id="${id}" x2="0" y2="1">${stops.map(([at, color]) => `<stop offset="${at}" stop-color="${color}"/>`).join('')}</linearGradient>`;
const crowd = `<path d="M0 400V330${Array.from({ length: 10 }, (_, i) => `q15-${22 + (i % 3) * 8} 30 0`).join('')}V400Z" fill="#020302"/>`;

const svg = (defs: string, body: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400" width="300" height="400"><defs>${defs}</defs>${body}</svg>`)}`;
const fill = (id: string) => `<rect width="300" height="400" fill="url(#${id})"/>`;

const WHEEL = Array.from({ length: 12 }, (_, i) => {
  const a = (i * Math.PI) / 6;
  return `<path d="M180 160L${(180 + 100 * Math.cos(a)).toFixed(0)} ${(160 + 100 * Math.sin(a)).toFixed(0)}" stroke="#ffc878" stroke-width="2" opacity=".6"/>`;
}).join('');

export const DEMO_ART = {
  stage: svg(down('b', [[0, '#1a0a1c'], [.7, '#020202']]) + glow('g', PINK), `${fill('b')}<ellipse cx="150" cy="130" rx="170" ry="150" fill="url(#g)"/>${rays(150, 40, 5, 55, 125, NEON, 5)}${crowd}`),
  lasers: svg(down('b', [[0, '#000'], [1, '#0a2a0a']]), `${fill('b')}${rays(150, 0, 13, 20, 160, NEON, 3)}${crowd}`),
  sunrise: svg(down('b', [[0, '#2a1f4a'], [.45, '#ff8a5c'], [.52, '#ffcf8a'], [.54, '#112233'], [1, '#050a10']]), `${fill('b')}<circle cx="190" cy="196" r="26" fill="#fff3d0"/>`),
  beach: svg(down('b', [[0, '#ff9e5e'], [.6, '#c74b8a'], [1, '#2a1438']]) + glow('g', '#ffe0a8'), `${fill('b')}<circle cx="210" cy="120" r="130" fill="url(#g)"/><path d="M0 330q75-18 150 0t150 0V400H0Z" fill="#1d0f28"/>`),
  club: svg(down('b', [[0, '#12051a'], [1, '#050208']]) + glow('g', PINK) + glow('h', '#7850ff'), `${fill('b')}<circle cx="180" cy="120" r="150" fill="url(#g)"/><circle cx="90" cy="240" r="110" fill="url(#h)"/>${crowd}`),
  wheel: svg(down('b', [[0, '#1b0b2e'], [1, '#08040f']]), `${fill('b')}${WHEEL}<circle cx="180" cy="160" r="100" fill="none" stroke="${PINK}" stroke-width="5"/><path d="M180 160L130 400M180 160L230 400" stroke="#555" stroke-width="5"/>`),
  squad: svg(down('b', [[0, '#3a1a10'], [1, '#0d0606']]) + glow('g', '#ffb36b') + glow('h', '#ff7a59'), `${fill('b')}<circle cx="105" cy="180" r="130" fill="url(#g)"/><circle cx="210" cy="200" r="110" fill="url(#h)"/>${crowd}`),
};
