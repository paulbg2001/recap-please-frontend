// The story's own 140 BPM loop, made with Web Audio (prototype: initAudio, kick, nz, sched). Nothing is downloaded.

export const BPM = 140;
const SIXTEENTH = 60 / BPM / 4;
const AHEAD_S = .12;
const VOLUME = .55;

export class Beat {
  private readonly ctx: AudioContext;
  private readonly master: GainNode;
  private readonly noise: AudioBuffer;
  private readonly onKick?: () => void;
  private timer = 0;
  private startedAt = 0;
  private next = 0;
  private step = 0;
  playing = false;

  /** Call from a tap: browsers keep audio silent otherwise. */
  constructor(ctx: AudioContext, output: AudioNode, onKick?: () => void) {
    this.ctx = ctx;
    this.onKick = onKick;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(output);
    this.noise = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
    const samples = this.noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    this.pad();
  }

  async play(): Promise<void> {
    await this.ctx.resume();
    this.next = this.ctx.currentTime + .05;
    this.startedAt = this.next;
    this.step = 0;
    clearInterval(this.timer);
    this.timer = window.setInterval(() => this.schedule(), 25);
    this.master.gain.setTargetAtTime(VOLUME, this.ctx.currentTime, .4);
    this.playing = true;
  }

  stop(): void {
    clearInterval(this.timer);
    this.master.gain.setTargetAtTime(0, this.ctx.currentTime, .15);
    this.playing = false;
  }

  /** Beats since the start; null when silent. */
  clock(): number | null {
    return this.playing ? (this.ctx.currentTime - this.startedAt) / (60 / BPM) : null;
  }

  async close(): Promise<void> {
    clearInterval(this.timer);
    this.playing = false;
    await this.ctx.close();
  }

  private pad(): void {
    const gain = this.ctx.createGain();
    gain.gain.value = .045;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    gain.connect(filter).connect(this.master);
    for (const note of [220, 261.6, 329.6, 392]) {
      for (const detune of [-7, 7]) {
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = note / 2;
        osc.detune.value = detune;
        osc.connect(gain);
        osc.start();
      }
    }
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = .07;
    const depth = this.ctx.createGain();
    depth.gain.value = 500;
    lfo.connect(depth).connect(filter.frequency);
    lfo.start();
  }

  private kick(at: number): void {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.frequency.setValueAtTime(160, at);
    osc.frequency.exponentialRampToValueAtTime(42, at + .12);
    gain.gain.setValueAtTime(.9, at);
    gain.gain.exponentialRampToValueAtTime(.001, at + .9);
    osc.connect(gain).connect(this.master);
    osc.start(at);
    osc.stop(at + 1);
    if (this.onKick) setTimeout(this.onKick, Math.max(0, (at - this.ctx.currentTime) * 1000));
  }

  private hit(at: number, seconds: number, hz: number, volume: number, type: BiquadFilterType): void {
    const source = this.ctx.createBufferSource();
    source.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = hz;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(.001, at + seconds);
    source.connect(filter).connect(gain).connect(this.master);
    source.start(at);
    source.stop(at + seconds + .02);
  }

  private schedule(): void {
    // After a pause (hidden tab), go on from now instead of playing everything that was missed
    if (this.next < this.ctx.currentTime - 1) this.next = this.ctx.currentTime;
    while (this.next < this.ctx.currentTime + AHEAD_S) {
      const at = this.next;
      const s = this.step % 16;
      const roll = Math.floor(this.step / 16) % 4 === 3 && s >= 12;
      if (s === 0 || s === 7 || s === 10) this.kick(at);
      if (s === 8) this.hit(at, .22, 1800, .35, 'bandpass');
      if (s % 2 === 0 || roll) this.hit(at, .04, 8000, roll ? .09 : .12, 'highpass');
      if (roll) this.hit(at + SIXTEENTH / 2, .03, 8000, .07, 'highpass');
      this.next += SIXTEENTH;
      this.step++;
    }
  }
}
