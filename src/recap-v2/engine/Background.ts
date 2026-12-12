// The WebGL canvas behind the story (brief, section 5).
import { worldShader } from './worlds.frag';

/** WA, WB: the worlds before and after the transition F. The rest: brief, section 5.1. */
export type Uniforms = { T: number; TR: number; F: number; WA: number; WB: number; V: number; B: number; BT: number; Y: number; M: [number, number] };

const VERTEX = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FALLBACK = 'radial-gradient(circle at 50% 60%, #0a3a08, #050505 60%)';
const NAMES = ['R', 'T', 'TR', 'F', 'TOP', 'V', 'B', 'BT', 'Y', 'M'] as const;
const COMPILE_EVERY_MS = 150;
/** Frames measured before deciding that the phone can't keep up. */
const SAMPLE = 90;
const SLOW_FRAME_S = 1 / 40;
const MIN_SCALE = .55;

type World = { program: WebGLProgram; ready: boolean; at: Partial<Record<(typeof NAMES)[number], WebGLUniformLocation | null>> };

export class Background {
  private readonly canvas: HTMLCanvasElement;
  private readonly gl: WebGLRenderingContext | null;
  private readonly octaves: number;
  private readonly worlds = new Map<number, World>();
  /** Not compiled yet, in the order the story needs them. */
  private readonly waiting: number[];
  /** Every world asked for, so that one that fails isn't compiled again at each frame. */
  private readonly known: Set<number>;
  /** Lets a link finish in the background; without it, asking about a program waits for it. */
  private readonly parallel: { COMPLETION_STATUS_KHR: number } | null;
  private readonly maxDpr: number;
  private readonly resized: ResizeObserver;
  private lastCompile = 0;
  private scale = 1;
  private frames = 0;
  private frameTime = 0;

  constructor(canvas: HTMLCanvasElement, phone: boolean, worlds: number[]) {
    this.canvas = canvas;
    this.octaves = phone ? 3 : 5;
    this.maxDpr = phone ? 1 : 1.5;
    this.known = new Set(worlds);
    this.waiting = [...this.known];
    this.gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    this.parallel = this.gl?.getExtension('KHR_parallel_shader_compile') as { COMPLETION_STATUS_KHR: number } | null ?? null;
    canvas.style.background = FALLBACK;
    if (this.gl) this.setUp(this.gl);
    this.resized = new ResizeObserver(() => this.size());
    this.resized.observe(canvas);
    this.size();
  }

  private setUp(gl: WebGLRenderingContext): void {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    // One triangle larger than the screen
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    // The next world comes with its colour already multiplied by its coverage
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(.02, .02, .02, 1);
  }

  private compile(gl: WebGLRenderingContext, world: number): void {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, worldShader(world, this.octaves)]] as const) {
      const shader = gl.createShader(type);
      if (!shader) return;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, 'p');
    gl.linkProgram(program);
    this.worlds.set(world, { program, ready: false, at: {} });
  }

  /** The program of a world, or null while it is still being made. */
  private ready(gl: WebGLRenderingContext, id: number): World | null {
    if (this.waiting.includes(id)) {
      this.waiting.splice(this.waiting.indexOf(id), 1);
      this.compile(gl, id);
    }
    const world = this.worlds.get(id);
    if (!world || world.ready) return world ?? null;
    if (this.parallel && !gl.getProgramParameter(world.program, this.parallel.COMPLETION_STATUS_KHR)) return null;
    if (!gl.getProgramParameter(world.program, gl.LINK_STATUS)) {
      if (!gl.isContextLost()) console.error(`Recap world ${id}:`, gl.getProgramInfoLog(world.program));
      this.worlds.delete(id);
      return null;
    }
    for (const name of NAMES) world.at[name] = gl.getUniformLocation(world.program, name);
    world.ready = true;
    return world;
  }

  /** Asks for a world, also one the constructor wasn't told about, and says whether it can be drawn yet. */
  has(id: number): boolean {
    if (!this.known.has(id)) {
      this.known.add(id);
      this.waiting.push(id);
    }
    return !!this.gl && !this.gl.isContextLost() && this.ready(this.gl, id) !== null;
  }

  /** One world at a time, so that scrolling stays smooth meanwhile. */
  private warmUp(gl: WebGLRenderingContext, now: number): void {
    const [next] = this.waiting;
    if (next === undefined || now - this.lastCompile < COMPILE_EVERY_MS) return;
    this.lastCompile = now;
    this.ready(gl, next);
  }

  private size(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, this.maxDpr) * this.scale;
    this.canvas.width = Math.max(1, Math.round(this.canvas.clientWidth * dpr));
    this.canvas.height = Math.max(1, Math.round(this.canvas.clientHeight * dpr));
    this.gl?.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  draw(u: Uniforms): void {
    const { gl } = this;
    if (!gl || gl.isContextLost()) return;
    gl.disable(gl.BLEND);
    if (!this.pass(gl, u.WA, u, 0)) gl.clear(gl.COLOR_BUFFER_BIT);
    if (u.F > .001) {
      gl.enable(gl.BLEND);
      this.pass(gl, u.WB, u, 1);
    }
    this.warmUp(gl, performance.now());
  }

  /** top: 1 for the next world, over the current one. */
  private pass(gl: WebGLRenderingContext, id: number, u: Uniforms, top: number): boolean {
    const world = this.ready(gl, id);
    if (!world) return false;
    const { at } = world;
    const set = (name: keyof typeof at, value: number) => gl.uniform1f(at[name] ?? null, value);
    gl.useProgram(world.program);
    gl.uniform2f(at.R ?? null, this.canvas.width, this.canvas.height);
    gl.uniform2f(at.M ?? null, u.M[0], u.M[1]);
    set('T', u.T); set('TR', u.TR); set('F', u.F); set('TOP', top);
    set('V', u.V); set('B', u.B); set('BT', u.BT); set('Y', u.Y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return true;
  }

  /** Fewer pixels when the frames are slow on average. */
  adapt(dt: number): void {
    // Compiling is slow by itself and says nothing about drawing
    if (this.waiting.length) return;
    this.frameTime += dt;
    if (++this.frames < SAMPLE) return;
    if (this.frameTime / this.frames > SLOW_FRAME_S && this.scale > MIN_SCALE) {
      this.scale = Math.max(MIN_SCALE, this.scale - .15);
      this.size();
    }
    this.frames = 0;
    this.frameTime = 0;
  }

  /** The context itself goes away with the canvas. */
  dispose(): void {
    this.resized.disconnect();
  }
}
