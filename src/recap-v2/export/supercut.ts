// Track 11's export: 15 seconds, 1080 × 1920, a hard cut every two beats, over the story's own loop.
// Recorded in real time from a canvas, on the phone: no clip leaves it, and no library is needed.
import { mapLimit } from '../../upload/readShot';
import { Beat, BPM } from '../engine/Beat';

export const CUT_SECONDS = 15;
/** Two beats. */
export const SLICE_SECONDS = (60 / BPM) * 2;

const W = 1080;
const H = 1920;
const FPS = 30;
const VIDEO_BITS = 10_000_000;
/** A phone that can't open a clip by then gets its picture instead. */
const LOAD_MS = 6000;
const DECODE_AT_ONCE = 3;
/** The app that gets the file wants mp4; webm is for the browsers that can't make one. */
const FORMATS = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];

export type CutClip = { id: string; label: string; src: string | null; file?: File };

type Media = { label: string; picture: HTMLImageElement | null; video: HTMLVideoElement | null; from: number; url: string | null };

/** The clip on screen at a moment: hard cuts, in order, over and over. */
export const clipAt = (seconds: number, clips: number) => Math.floor(seconds / SLICE_SECONDS) % clips;

function format(): string | null {
  if (typeof MediaRecorder === 'undefined' || !('captureStream' in HTMLCanvasElement.prototype)) return null;
  return FORMATS.find((type) => MediaRecorder.isTypeSupported(type)) ?? null;
}

export const canExportCut = () => format() !== null;

function event(target: EventTarget, name: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${name} timeout`)), LOAD_MS);
    const settle = (done: () => void) => () => { clearTimeout(timer); done(); };
    target.addEventListener(name, settle(resolve), { once: true });
    target.addEventListener('error', settle(() => reject(new Error('decode'))), { once: true });
  });
}

async function loadPicture(src: string | null): Promise<HTMLImageElement | null> {
  if (!src) return null;
  const img = new Image();
  img.src = src;
  return img.decode().then(() => img, () => null);
}

/** A video waits, paused, at the middle of the clip. */
async function load({ label, src, file }: CutClip): Promise<Media> {
  const media: Media = { label, picture: await loadPicture(src), video: null, from: 0, url: null };
  if (!file || !(file.type.startsWith('video/') || /\.(mov|mp4|m4v|3gp)$/i.test(file.name))) return media;
  const video = document.createElement('video');
  media.url = URL.createObjectURL(file);
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.src = media.url;
  try {
    await event(video, 'loadeddata');
    media.from = Number.isFinite(video.duration) ? Math.max(0, video.duration / 2 - SLICE_SECONDS / 2) : 0;
    const seeked = event(video, 'seeked');
    video.currentTime = media.from;
    await seeked;
    if (video.videoWidth) media.video = video;
  } catch {
    // this browser can't play it: the picture stands in
  }
  return media;
}

function draw(ctx: CanvasRenderingContext2D, { video, picture, label }: Media, progress: number): void {
  ctx.fillStyle = '#050505';
  ctx.fillRect(0, 0, W, H);
  const frame = video ?? picture;
  const width = video?.videoWidth ?? picture?.naturalWidth ?? 0;
  const height = video?.videoHeight ?? picture?.naturalHeight ?? 0;
  if (frame && width && height) {
    // The preview's slow push: 1.18 → 1, from the left
    const ease = 1 - (1 - Math.min(1, progress)) ** 2;
    const scale = Math.max(W / width, H / height) * (1.18 - .18 * ease);
    const [w, h] = [width * scale, height * scale];
    const spare = (w - W) / 2;
    ctx.drawImage(frame, (W - w) / 2 - Math.min(spare, W * .03) * (1 - ease), (H - h) / 2, w, h);
  }
  const shade = ctx.createLinearGradient(0, H * .7, 0, H);
  shade.addColorStop(0, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(0,0,0,.75)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, H * .7, W, H * .3);
  ctx.font = '92px Anton, Impact, sans-serif';
  ctx.fillStyle = '#f4f4ef';
  ctx.fillText(label.toUpperCase(), 64, H - 190, W - 128);
  ctx.font = '48px Anton, Impact, sans-serif';
  ctx.fillText('RECAP, ', 64, H - 100);
  const x = 64 + ctx.measureText('RECAP, ').width;
  ctx.fillStyle = '#62ff3b';
  ctx.fillText('PLEASE!', x, H - 100);
}

/**
 * Takes as long as the cut lasts. Call from a tap, for the sound.
 * Rejects when the page is hidden meanwhile: the browser stops drawing, and the video would freeze.
 */
export async function exportCut(clips: CutClip[], onSecond: (second: number) => void, signal: AbortSignal): Promise<File> {
  const type = format();
  if (!type || !clips.length) throw new Error('export not supported');
  // Right away, still inside the tap
  const audio = new AudioContext();
  const sound = audio.createMediaStreamDestination();
  const beat = new Beat(audio, sound);
  const media: Media[] = [];

  try {
    await Promise.all([
      mapLimit(clips, DECODE_AT_ONCE, async (clip, i) => { media[i] = await load(clip); }),
      document.fonts.load('92px Anton'),
    ]);
    signal.throwIfAborted();

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('No 2D canvas');
    draw(ctx, media[0], 0);

    const stream = new MediaStream([...canvas.captureStream(FPS).getTracks(), ...sound.stream.getAudioTracks()]);
    const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: VIDEO_BITS });
    const chunks: Blob[] = [];
    recorder.addEventListener('dataavailable', (e) => { if (e.data.size) chunks.push(e.data); });
    const stopped = new Promise<void>((resolve) => recorder.addEventListener('stop', () => resolve(), { once: true }));

    await beat.play();
    recorder.start();
    try {
      await play(ctx, media, onSecond, signal);
    } finally {
      recorder.stop();
      stream.getTracks().forEach((track) => track.stop());
    }
    await stopped;
    const container = type.split(';')[0];
    return new File(chunks, `recap-15s.${container === 'video/mp4' ? 'mp4' : 'webm'}`, { type: container });
  } finally {
    void beat.close();
    for (const { video, url } of media) {
      if (video) { video.pause(); video.removeAttribute('src'); video.load(); }
      if (url) URL.revokeObjectURL(url);
    }
  }
}

function play(ctx: CanvasRenderingContext2D, media: Media[], onSecond: (second: number) => void, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const start = performance.now();
    let slice = -1;
    let second = -1;
    let raf = 0;
    const stop = (done: () => void) => {
      cancelAnimationFrame(raf);
      signal.removeEventListener('abort', aborted);
      document.removeEventListener('visibilitychange', hidden);
      done();
    };
    const aborted = () => stop(() => reject(new DOMException('Stopped', 'AbortError')));
    const hidden = () => { if (document.hidden) stop(() => reject(new Error('hidden'))); };
    signal.addEventListener('abort', aborted);
    document.addEventListener('visibilitychange', hidden);

    raf = requestAnimationFrame(function frame(now) {
      const t = Math.max(0, now - start) / 1000;
      if (t >= CUT_SECONDS) return stop(resolve);
      const current = media[clipAt(t, media.length)];
      const index = Math.floor(t / SLICE_SECONDS);
      if (index !== slice) {
        const previous = slice < 0 ? null : media[slice % media.length];
        if (previous?.video) {
          // Back to its start, ready for its next turn
          previous.video.pause();
          previous.video.currentTime = previous.from;
        }
        void current.video?.play().catch(() => { /* its paused frame is drawn */ });
        slice = index;
      }
      draw(ctx, current, t / SLICE_SECONDS - index);
      if (Math.floor(t) !== second) {
        second = Math.floor(t);
        onSecond(second);
      }
      raf = requestAnimationFrame(frame);
    });
  });
}
