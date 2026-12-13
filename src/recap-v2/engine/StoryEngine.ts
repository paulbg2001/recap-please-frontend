// Ties the scroll position to the shader and to the track overlays (prototype: update, loop).
// It writes opacity, transforms and the shown/hidden classes itself: React only hears when a track opens or closes.
import { buzz } from '../../ui/buzz';
import { AutoResume } from './autoResume';
import { SnapTimer } from './snapTimer';
import { Background } from './Background';
import { Beat, BPM } from './Beat';
import type { LookAround } from './LookAround';
import { clamp01, isBodyShown, isReading, isWidgetShown, isWordShown, OVERLAY_END, overlayOpacity, sceneAt, snapTop, stepCalm, storySpeed, trackAt, trackTop, worldsAt, type Calm, type Layout } from './scroll';

/** The 360° main stage: the only world that follows the beat. */
const PANO_WORLD = 13;
const MAX_FRAME_S = .05;
/** Touching these is an interaction: holding one doesn't bring autoplay back when let go. */
const CONTROLS = 'button, a, input, label, video, .v-pano, .v-sv';
/** A resting finger wobbles this much. */
const HOLD_SLOP_PX = 10;
/** Autoplay speeds, in screens per second. */
const READ_SPEED = .2;
const TRAVEL_SPEED = .55;
/** How long the page takes to settle on a slide. */
const GLIDE_MS = 300;

type Options = {
  /** World ids: hero, one per track, outro. */
  worlds: number[];
  phone: boolean;
  reduced: boolean;
  look: LookAround;
  /** The track whose widget is on screen, or -1. */
  onShown: (track: number) => void;
  onAuto: (playing: boolean) => void;
  onSound: (playing: boolean) => void;
};

type Overlay = { el: HTMLElement; text: HTMLElement; words: HTMLElement[]; body: HTMLElement; widget: HTMLElement };

export class StoryEngine {
  private readonly root: HTMLElement;
  private readonly options: Options;
  private readonly background: Background;
  private readonly overlays: Overlay[];
  private readonly hero: HTMLElement;
  private readonly chapter: HTMLElement | null;
  private readonly outro: HTMLElement;
  private readonly bars: HTMLElement[];
  private readonly links: HTMLElement[];
  private readonly off = new AbortController();
  private raf = 0;
  private beat: Beat | null = null;
  private auto = false;
  private autoY = 0;
  // Not in the outro: there the fan swipes the cards, and the page must not move by itself
  private readonly resume = new AutoResume(() => { if (window.scrollY < this.outro.offsetTop - 80) this.setAuto(true); });
  private readonly snap = new SnapTimer((y, down) => {
    const top = snapTop(y, down, this.layout());
    if (top === null) return;
    if (this.options.reduced) window.scrollTo({ top, behavior: 'instant' });
    else this.glide = { from: window.scrollY, to: top, start: performance.now() };
  });
  /** The way to a slide, stepped by the frame loop: the browser's smooth scroll takes as long as it likes. */
  private glide: { from: number; to: number; start: number } | null = null;
  private touched = false;
  private track = -2;
  private shown = -1;
  // Read by the next frame
  private target = 0;
  private kick = 0;
  private pointer: [number, number] = [0, 0];

  constructor(root: HTMLElement, canvas: HTMLCanvasElement, options: Options) {
    const find = <T extends HTMLElement>(selector: string) => [...root.querySelectorAll<T>(selector)];
    this.root = root;
    this.options = options;
    this.hero = find('[data-hero]')[0];
    this.chapter = find('[data-chapter]')[0] ?? null;
    this.outro = find('[data-outro]')[0];
    this.bars = find('[data-bar]');
    this.links = find('[data-link]');
    this.overlays = find('[data-track]').map((el) => ({
      el,
      text: el.querySelector<HTMLElement>('.v-tx')!,
      words: [...el.querySelectorAll<HTMLElement>('.v-w')],
      body: el.querySelector<HTMLElement>('.v-tx p')!,
      widget: el.querySelector<HTMLElement>('.v-vx')!,
    }));
    this.background = new Background(canvas, options.phone, options.worlds);

    const on = (target: EventTarget, type: string, fn: (e: Event) => void) =>
      target.addEventListener(type, fn, { signal: this.off.signal, passive: true });
    on(window, 'scroll', () => {
      this.update();
      if (this.auto) return;
      this.resume.scrolled(window.scrollY);
      this.snap.scrolled(window.scrollY);
    });
    on(window, 'resize', () => this.update());
    on(window, 'wheel', () => {
      this.glide = null;
      this.interrupt();
      this.snap.gesture(window.scrollY);
    });
    let touchAt: [number, number] = [0, 0];
    on(window, 'touchstart', (e) => {
      this.touched = true;
      const target = e.target as Element;
      const { clientX, clientY } = (e as TouchEvent).touches[0];
      touchAt = [clientX, clientY];
      this.glide = null;
      this.snap.press(window.scrollY);
      // Its own button toggles it: stopping here too would start it again on the click
      if (target.closest('[data-auto]')) return;
      this.resume.press(window.scrollY, this.auto, !!target.closest(CONTROLS));
      this.switchAuto(false);
    });
    on(window, 'touchmove', (e) => {
      const { clientX, clientY } = (e as TouchEvent).touches[0];
      if (Math.hypot(clientX - touchAt[0], clientY - touchAt[1]) > HOLD_SLOP_PX) this.resume.drag();
    });
    const lifted = (e: Event) => {
      if ((e as TouchEvent).touches.length) return;
      this.snap.release();
      this.resume.release();
    };
    on(window, 'touchend', lifted);
    on(window, 'touchcancel', lifted);
    on(window, 'pointermove', (e) => {
      const { clientX, clientY, pointerType } = e as PointerEvent;
      if (pointerType === 'mouse') this.pointer = [clientX / window.innerWidth - .5, .5 - clientY / window.innerHeight];
    });
    on(window, 'keydown', (e) => {
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes((e as KeyboardEvent).key)) {
        this.glide = null;
        this.interrupt();
        this.snap.gesture(window.scrollY);
      }
    });
    on(document, 'visibilitychange', () => {
      if (document.hidden) {
        this.interrupt(true);
        this.stopSnap();
        if (this.beat?.playing) this.mute();
      }
    });

    this.update();
    this.run();
  }

  dispose(): void {
    this.off.abort();
    this.resume.cancel();
    this.snap.cancel();
    cancelAnimationFrame(this.raf);
    this.background.dispose();
    void this.beat?.close();
  }

  /** Something the fan did: autoplay stops, and comes back after the next scroll. */
  private interrupt(fresh = false): void {
    this.resume.interrupt(window.scrollY, this.auto, fresh);
    this.switchAuto(false);
  }

  /** On or off for good: the button, the end of the page. */
  setAuto(on: boolean): void {
    this.resume.cancel();
    this.switchAuto(on);
  }

  private switchAuto(on: boolean): void {
    if (on === this.auto) return;
    this.auto = on;
    if (on) this.stopSnap();
    this.autoY = window.scrollY;
    this.options.onAuto(on);
  }

  toggleAuto(): void {
    this.setAuto(!this.auto);
  }

  /** From a tap only. */
  async play(): Promise<void> {
    if (!this.beat) {
      const ctx = new AudioContext();
      this.beat = new Beat(ctx, ctx.destination, () => { this.kick = 1; });
    }
    try {
      await this.beat.play();
      this.options.onSound(true);
    } catch {
      this.options.onSound(false);   // no audio on this phone: the story goes on without
    }
  }

  mute(): void {
    this.beat?.stop();
    this.options.onSound(false);
  }

  toggleSound(): void {
    if (this.beat?.playing) this.mute();
    else void this.play();
  }

  scrollTo(top: number): void {
    this.interrupt(true);
    this.stopSnap();
    window.scrollTo({ top, behavior: this.options.reduced ? 'auto' : 'smooth' });
  }

  scrollToTrack(i: number): void {
    this.scrollTo(i < this.overlays.length ? trackTop(i, this.layout()) : this.outro.offsetTop);
  }

  private layout(): Layout {
    return { heroH: this.hero.offsetHeight, chapterH: this.chapter?.offsetHeight ?? 1, tracks: this.overlays.length };
  }

  private update(): void {
    const y = window.scrollY;
    const layout = this.layout();
    const { index, local } = trackAt(y, layout);
    this.target = sceneAt(y, layout);

    const past = (y - layout.heroH) / layout.chapterH;
    const intoOutro = (y - layout.heroH - layout.chapterH * layout.tracks) / (window.innerHeight * .3);
    this.bars.forEach((bar, i) => {
      bar.style.transform = `scaleX(${clamp01(i < layout.tracks ? past - i : intoOutro)})`;
    });

    this.overlays.forEach(({ el, text, words, body, widget }, i) => {
      const open = i === index && local < OVERLAY_END;
      el.classList.toggle('v-on', open);
      el.style.opacity = String(open ? overlayOpacity(local) : 0);
      text.style.transform = open ? `translateY(${-local * (this.options.phone ? 20 : 50)}px)` : '';
      words.forEach((word, j) => word.classList.toggle('v-v', open && isWordShown(local, j, words.length)));
      body.classList.toggle('v-v', open && isBodyShown(local));
      widget.classList.toggle('v-v', open && isWidgetShown(local));
    });

    const shown = index < layout.tracks && isWidgetShown(local) ? index : -1;
    if (shown !== this.shown) {
      this.shown = shown;
      this.options.onShown(shown);
    }
    if (index !== this.track) {
      this.track = index;
      if (this.touched && index >= 0) buzz(8);
      this.links.forEach((link, i) => link.classList.toggle('v-on', i === Math.min(index, layout.tracks)));
    }
    this.root.classList.toggle('v-inout', y > this.outro.offsetTop - 80);
  }

  private run(): void {
    const { worlds, reduced, look } = this.options;
    const start = performance.now();
    let last = start;
    let lastY = window.scrollY;
    // Opens on the right world when coming back from the profile
    let scene = this.target;
    let velocity = 0;
    let storyTime = 0;
    let rest: Calm = { still: 0, calm: reduced ? 1 : 0 };
    let halfBeat = 0;
    const mouse: [number, number] = [0, 0];

    const frame = (now: number) => {
      const elapsed = Math.max(0, (now - last) / 1000);
      const dt = Math.min(MAX_FRAME_S, elapsed);
      last = now;
      const time = (now - start) / 1000;
      if (this.auto) this.autoScroll(dt);
      if (this.glide) this.stepGlide(now);

      const y = window.scrollY;
      velocity += ((y - lastY) / Math.max(dt, .001) / window.innerHeight - velocity) * .15;
      lastY = y;
      scene += (this.target - scene) * (1 - .002 ** dt);

      const beats = this.beat?.clock() ?? null;
      if (beats === null && Math.floor((time * BPM) / 120) !== halfBeat) {
        halfBeat = Math.floor((time * BPM) / 120);
        this.kick = .75;
      }
      this.kick *= .02 ** dt;

      if (!reduced) rest = stepCalm(rest, dt, velocity, isReading(y, this.layout()));
      storyTime += dt * storySpeed(rest.calm);
      look.step(dt, time, !reduced);
      mouse.forEach((m, i) => { mouse[i] = m + (this.pointer[i] - m) * .05; });

      const { from, to, mix } = worldsAt(reduced ? Math.round(this.target) : scene, worlds);
      this.background.draw({
        T: storyTime, TR: time, F: mix, WA: from, WB: to, V: reduced ? 0 : velocity,
        B: from === PANO_WORLD || to === PANO_WORLD ? this.kick : 0,
        BT: beats ?? (time * BPM) / 60, Y: look.yaw, M: mouse,
      });
      this.background.adapt(elapsed < 1 ? elapsed : 0);
      this.raf = requestAnimationFrame(frame);
    };
    this.raf = requestAnimationFrame(frame);
  }

  private stopSnap(): void {
    this.snap.cancel();
    this.glide = null;
  }

  private stepGlide(now: number): void {
    const { from, to, start } = this.glide!;
    const t = clamp01((now - start) / GLIDE_MS);
    // Ease out: quick to leave, soft to land
    window.scrollTo({ top: from + (to - from) * (1 - (1 - t) ** 3), behavior: 'instant' });
    if (t === 1) this.glide = null;
  }

  private autoScroll(dt: number): void {
    const layout = this.layout();
    const { index, local } = trackAt(window.scrollY, layout);
    const speed = index >= 0 && index < layout.tracks && local <= .6 ? READ_SPEED : TRAVEL_SPEED;
    // Kept apart: scrollY is rounded, and the fractions add up
    this.autoY += window.innerHeight * dt * speed;
    window.scrollTo(0, this.autoY);
    if (this.autoY + window.innerHeight >= document.documentElement.scrollHeight - 2) this.setAuto(false);
  }
}
