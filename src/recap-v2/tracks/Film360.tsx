// Track 08 with real footage: an equirectangular video seen from inside, behind the text like the drawn worlds.
import { useEffect, useRef } from 'react';
import type { LookAround } from '../engine/LookAround';

const VERTEX = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
// .84: the tangent of half the 80° the screen shows from top to bottom
const FRAGMENT = `precision highp float;
uniform sampler2D V;uniform vec2 R;uniform float Y,FRONT;
void main(){
  vec3 d=normalize(vec3((gl_FragCoord.xy*2.-R)/R.y*.84,1.));
  gl_FragColor=texture2D(V,vec2(fract((atan(d.x,d.z)+Y)/6.2831853+.5+FRONT),.5-asin(d.y)/3.1415926));
}`;
const MAX_DPR = 1.5;

type Props = {
  src: string;
  front?: number;
  /** Close enough to start downloading. */
  near: boolean;
  active: boolean;
  look: LookAround;
  reduced: boolean;
  /** What onShow said last. Until it is true the canvas is black, so it stays hidden. */
  shown: boolean;
  /** True from the first frame on screen; false when the video can't be shown and the drawn stage stays. */
  onShow: (shown: boolean) => void;
};

function setUp(gl: WebGLRenderingContext) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, 'p');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  // A video is rarely a power of two: no mipmaps, no repeat (the shader wraps around itself)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  const at = (name: string) => gl.getUniformLocation(program, name);
  return { size: at('R'), yaw: at('Y'), front: at('FRONT') };
}

export function Film360({ src, front = 0, near, active, look, reduced, shown, onShow }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const video = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const el = canvas.current;
    const gl = el?.getContext('webgl', { antialias: false, alpha: false });
    if (!near || !el || !gl) return;
    const at = setUp(gl);
    if (!at) return;
    const film = document.createElement('video');
    Object.assign(film, { muted: true, loop: true, playsInline: true, preload: 'auto', crossOrigin: 'anonymous' });
    film.src = src;
    film.load();
    video.current = film;

    let frame = 0;
    let drawn = false;
    let failed = false;
    const fail = () => {
      failed = true;
      onShow(false);
    };
    film.addEventListener('error', fail);
    const draw = () => {
      if (failed) return;
      frame = requestAnimationFrame(draw);
      if (film.readyState < film.HAVE_CURRENT_DATA) return;
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      const width = Math.max(1, Math.round(el.clientWidth * dpr));
      const height = Math.max(1, Math.round(el.clientHeight * dpr));
      if (el.width !== width || el.height !== height) {
        el.width = width;
        el.height = height;
        gl.viewport(0, 0, width, height);
      }
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, film);
      } catch {
        return fail();   // another site's video without CORS
      }
      if (!drawn && gl.getError() !== gl.NO_ERROR) return fail();   // bigger than this phone's textures
      gl.uniform2f(at.size, width, height);
      gl.uniform1f(at.yaw, look.yaw);
      gl.uniform1f(at.front, front / 360);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!drawn) {
        drawn = true;
        onShow(true);
      }
    };
    draw();

    return () => {
      cancelAnimationFrame(frame);
      film.removeEventListener('error', fail);
      film.pause();
      film.removeAttribute('src');
      film.load();
      video.current = null;
      onShow(false);
    };
  }, [src, front, near, look, onShow]);

  useEffect(() => {
    const film = video.current;
    if (!film) return;
    // Less motion: a still picture, which the fan can still look around
    if (active && !reduced) film.play().catch(() => { /* the first frame stays */ });
    else film.pause();
  }, [active, near, src, reduced]);

  return <canvas ref={canvas} className={`v-gl v-film ${active && shown ? 'v-on' : ''}`} aria-hidden="true" />;
}
