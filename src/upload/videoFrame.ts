// One frame of a video, drawn small on a canvas: the video's thumbnail in the loading, the story and the poster.
// The video plays nowhere and is never uploaded; the browser only decodes the frame it needs.

/** Past the first black frames of most clips, still close to the start. */
const FRAME_AT_SECONDS = 0.6;
/** A phone that can't decode the video gives up here instead of holding the loading. */
const TIMEOUT_MS = 6000;

function once(target: HTMLVideoElement, event: string, ms: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${event} timeout`)), ms);
    target.addEventListener(event, () => { clearTimeout(timer); resolve(); }, { once: true });
    target.addEventListener('error', () => { clearTimeout(timer); reject(new Error('decode')); }, { once: true });
  });
}

/** Null when this browser can't decode the video (some HEVC files on desktop Chrome). Never throws. */
export async function videoFrame(file: Blob, maxSide: number): Promise<{ canvas: HTMLCanvasElement; durationSeconds: number | null } | null> {
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  // Muted and inline: the only way iOS decodes a video without a tap
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.src = url;
  try {
    await once(video, 'loadeddata', TIMEOUT_MS);
    const duration = Number.isFinite(video.duration) ? video.duration : null;
    video.currentTime = Math.min(FRAME_AT_SECONDS, (duration ?? 1) / 2);
    await once(video, 'seeked', TIMEOUT_MS);
    if (!video.videoWidth || !video.videoHeight) return null;
    const s = Math.min(1, maxSide / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(video.videoWidth * s);
    canvas.height = Math.round(video.videoHeight * s);
    canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
    return { canvas, durationSeconds: duration == null ? null : Math.round(duration) };
  } catch {
    return null;
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
}
