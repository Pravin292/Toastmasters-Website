import { AMBIENCE } from '../config/timeline';

/**
 * The sound of the Solar System sequence: a deep, slowly breathing drone with a soft wash of filtered noise, made
 * live with the Web Audio API (no recording, so nothing to license and nothing to download).
 *
 * It follows the intro clock: level(t) is a pure function of intro time, so skip, replay and seeking stay exact.
 * Nothing sounds until the visitor chooses "Begin with sound" (a user gesture, as browsers require).
 */
export class SpaceAmbience {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private bed: GainNode | null = null;
  private nodes: AudioScheduledSourceNode[] = [];
  private muted = true;
  private lastLevel = -1;

  static get supported() {
    return typeof window !== 'undefined' && ('AudioContext' in window || 'webkitAudioContext' in window);
  }

  /** Must be called from the click that starts the film. */
  unlock() {
    if (this.ctx || !SpaceAmbience.supported) {
      void this.ctx?.resume();
      return;
    }
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    this.master = master;

    // The bed is what level(t) moves; the master is the visitor's mute.
    const bed = ctx.createGain();
    bed.gain.value = 0;
    const warmth = ctx.createBiquadFilter();
    warmth.type = 'lowpass';
    warmth.frequency.value = 900;
    warmth.Q.value = 0.4;
    bed.connect(warmth).connect(master);
    this.bed = bed;

    // A low chord (A1, E2, A2, C#3 lightly) of slightly detuned sines: open and calm, never melodic.
    const voices: [number, number][] = [
      [55, 0.34],
      [55.35, 0.22],
      [82.41, 0.2],
      [110, 0.12],
      [110.6, 0.08],
      [138.59, 0.035],
    ];
    for (const [f, g] of voices) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      const gain = ctx.createGain();
      gain.gain.value = g;
      // Each voice breathes at its own slow rate, so the drone shifts without repeating.
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.03 + Math.random() * 0.05;
      const depth = ctx.createGain();
      depth.gain.value = g * 0.45;
      lfo.connect(depth).connect(gain.gain);
      osc.connect(gain).connect(bed);
      osc.start();
      lfo.start();
      this.nodes.push(osc, lfo);
    }

    // A faint wash of band-passed noise, swept very slowly: the "air" of the piece.
    const seconds = 4;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let brown = 0;
    for (let i = 0; i < data.length; i++) {
      brown = (brown + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      data[i] = brown * 3.2;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 420;
    band.Q.value = 0.7;
    const sweep = ctx.createOscillator();
    sweep.frequency.value = 0.045;
    const sweepDepth = ctx.createGain();
    sweepDepth.gain.value = 220;
    sweep.connect(sweepDepth).connect(band.frequency);
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.5;
    noise.connect(band).connect(noiseGain).connect(bed);
    noise.start();
    sweep.start();
    this.nodes.push(noise, sweep);
  }

  /** Level for a moment of the film: in with the Solar System, out during the descent. */
  static level(t: number) {
    const inn = Math.min(1, Math.max(0, t / AMBIENCE.fadeIn));
    const out = 1 - Math.min(1, Math.max(0, (t - AMBIENCE.fadeOutStart) / (AMBIENCE.fadeOutEnd - AMBIENCE.fadeOutStart)));
    const s = (x: number) => x * x * (3 - 2 * x);
    return s(inn) * s(out);
  }

  /** Called on every timeline update. Only touches the audio graph when the level has really changed. */
  follow(t: number) {
    if (!this.ctx || !this.bed) return;
    const level = SpaceAmbience.level(t);
    if (Math.abs(level - this.lastLevel) < 0.004) return;
    this.lastLevel = level;
    this.bed.gain.setTargetAtTime(level * 0.55, this.ctx.currentTime, 0.12);
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (!this.ctx || !this.master) return;
    if (!muted) void this.ctx.resume();
    this.master.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, muted ? 0.08 : 0.35);
  }

  get isMuted() {
    return this.muted;
  }

  /** Fades out (skip, end of the film). */
  stop() {
    if (!this.ctx || !this.master) return;
    this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.15);
  }

  dispose() {
    const ctx = this.ctx;
    if (!ctx) return;
    this.stop();
    this.ctx = null;
    window.setTimeout(() => {
      this.nodes.forEach((n) => {
        try { n.stop(); } catch { /* already stopped */ }
      });
      this.nodes = [];
      void ctx.close();
    }, 600);
  }
}
