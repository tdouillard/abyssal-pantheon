// WebAudio manager: a soft underwater pad and rumble that darken with depth, rare distant whale calls,
// and synthesized effects.
import type { Settings } from '../config/settings';
import { AMBIENT, SFX_GAP_MS, SOUND_BANK, Voice, type Layer, type Sfx } from './sounds';

const MIN_GAP_MS = 35;
const RAMP = 0.6;
const SILENT = 0.0001;
const SETTLE = 0.05;
const NOISE_SECONDS_SFX = 2;

export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private ambientBus: GainNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private echo: DelayNode | null = null;
  private noise: AudioBuffer | null = null;
  private depth = 0;
  private nextWhale = 0;
  private lastPlayed = new Map<Sfx, number>();
  private settings: Settings | null = null;

  /** Browsers only allow audio after a user gesture, so the context starts lazily. */
  unlock(): void {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    const ctx = new AudioContext();
    this.ctx = ctx;
    this.master = ctx.createGain();
    const compressor = ctx.createDynamicsCompressor();
    this.master.connect(compressor).connect(ctx.destination);
    this.sfxBus = ctx.createGain();
    this.sfxBus.connect(this.master);
    this.ambientFilter = ctx.createBiquadFilter();
    this.ambientFilter.type = 'lowpass';
    this.ambientFilter.Q.value = 0.5;
    this.ambientBus = ctx.createGain();
    this.ambientBus.connect(this.ambientFilter).connect(this.master);
    this.echo = this.makeEcho(ctx, this.ambientBus);
    this.noise = this.makeNoise(ctx, Math.max(AMBIENT.noiseSeconds, NOISE_SECONDS_SFX));
    this.startRumble(ctx);
    this.startPad(ctx);
    this.nextWhale = ctx.currentTime + AMBIENT.whaleEverySeconds[1];
    if (this.settings) this.applySettings(this.settings);
    this.setDepth(this.depth);
  }

  applySettings(settings: Settings): void {
    this.settings = settings;
    if (!this.ctx || !this.master || !this.sfxBus || !this.ambientBus) return;
    const now = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(settings.masterVolume, now, SETTLE);
    this.sfxBus.gain.setTargetAtTime(settings.sfxVolume, now, SETTLE);
    this.ambientBus.gain.setTargetAtTime(settings.musicVolume, now, SETTLE);
  }

  /** 0 at the surface, 1 in the deepest trench: closes the low-pass and brings the whales closer. */
  setDepth(depth: number): void {
    this.depth = depth;
    if (!this.ctx || !this.ambientFilter) return;
    const cutoff = AMBIENT.surfaceCutoff + (AMBIENT.deepCutoff - AMBIENT.surfaceCutoff) * depth;
    this.ambientFilter.frequency.setTargetAtTime(cutoff, this.ctx.currentTime, RAMP);
  }

  play(sfx: Sfx): void {
    const ctx = this.ctx;
    if (!ctx || !this.sfxBus) return;
    const now = performance.now();
    if (now - (this.lastPlayed.get(sfx) ?? 0) < (SFX_GAP_MS[sfx] ?? MIN_GAP_MS)) return;
    this.lastPlayed.set(sfx, now);
    SOUND_BANK[sfx].forEach((layer) => this.playLayer(ctx, layer, this.sfxBus as GainNode));
  }

  /** Called every frame to schedule distant whale calls. */
  update(): void {
    const ctx = this.ctx;
    if (!ctx || !this.echo || ctx.currentTime < this.nextWhale) return;
    const [surface, deep] = AMBIENT.whaleEverySeconds;
    const every = surface + (deep - surface) * this.depth;
    this.nextWhale = ctx.currentTime + every * (0.75 + Math.random() * 0.5);
    this.whaleCall(ctx, this.echo);
  }

  /** Brown noise whose last half-second is crossfaded into its start, so the loop has no seam. */
  private makeNoise(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const fade = Math.floor(ctx.sampleRate * AMBIENT.loopFade);
    const raw = new Float32Array(length + fade);
    let brown = 0;
    for (let i = 0; i < raw.length; i++) {
      brown = (brown + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      raw[i] = brown * 3.5;
    }
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = raw[i] ?? 0;
    for (let i = 0; i < fade; i++) {
      const t = i / fade;
      data[i] = (raw[length + i] ?? 0) * (1 - t) + (raw[i] ?? 0) * t;
    }
    return buffer;
  }

  private makeEcho(ctx: AudioContext, out: AudioNode): DelayNode {
    const delay = ctx.createDelay(1);
    delay.delayTime.value = AMBIENT.echoSeconds;
    const feedback = ctx.createGain();
    feedback.gain.value = AMBIENT.echoFeedback;
    delay.connect(feedback).connect(delay);
    delay.connect(out);
    return delay;
  }

  private startRumble(ctx: AudioContext): void {
    if (!this.noise || !this.ambientBus) return;
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = AMBIENT.rumbleCutoff;
    const gain = ctx.createGain();
    gain.gain.value = AMBIENT.rumbleGain;
    source.connect(filter).connect(gain).connect(this.ambientBus);
    source.start();
  }

  /** A quiet, slowly breathing chord under everything. */
  private startPad(ctx: AudioContext): void {
    if (!this.ambientBus) return;
    AMBIENT.padHz.forEach((hz, index) => {
      const gain = ctx.createGain();
      gain.gain.value = AMBIENT.padGain;
      const swell = ctx.createOscillator();
      const swellDepth = ctx.createGain();
      swell.frequency.value = AMBIENT.padSwellHz * (1 + index * 0.37);
      swellDepth.gain.value = AMBIENT.padGain * 0.6;
      swell.connect(swellDepth).connect(gain.gain);
      for (const detune of [-AMBIENT.padDetune, AMBIENT.padDetune]) {
        const osc = ctx.createOscillator();
        osc.type = Voice.Sine;
        osc.frequency.value = hz;
        osc.detune.value = detune;
        osc.connect(gain);
        osc.start();
      }
      gain.connect(this.ambientBus as GainNode);
      swell.start();
    });
  }

  /** A slow rising-then-falling call with vibrato, sent through the echo so it sounds far away. */
  private whaleCall(ctx: AudioContext, out: AudioNode): void {
    const [high, low] = AMBIENT.whaleHz;
    const base = high + (low - high) * this.depth;
    const start = ctx.currentTime;
    const end = start + AMBIENT.whaleSeconds;
    const osc = ctx.createOscillator();
    osc.type = Voice.Sine;
    osc.frequency.setValueAtTime(base, start);
    osc.frequency.linearRampToValueAtTime(base * 1.35, start + AMBIENT.whaleSeconds * 0.4);
    osc.frequency.linearRampToValueAtTime(base * 0.8, end);
    const vibrato = ctx.createOscillator();
    const vibratoDepth = ctx.createGain();
    vibrato.frequency.value = AMBIENT.whaleVibratoHz;
    vibratoDepth.gain.value = AMBIENT.whaleVibratoDepth;
    vibrato.connect(vibratoDepth).connect(osc.frequency);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(SILENT, start);
    gain.gain.linearRampToValueAtTime(AMBIENT.whaleGain, start + AMBIENT.whaleSeconds * 0.35);
    gain.gain.linearRampToValueAtTime(SILENT, end);
    osc.connect(gain).connect(out);
    osc.start(start);
    vibrato.start(start);
    osc.stop(end);
    vibrato.stop(end);
  }

  private playLayer(ctx: AudioContext, layer: Layer, bus: AudioNode): void {
    const start = ctx.currentTime + (layer.delay ?? 0);
    const end = start + layer.seconds;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = layer.cutoff;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(SILENT, start);
    gain.gain.exponentialRampToValueAtTime(layer.gain, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(SILENT, end);
    filter.connect(gain).connect(bus);
    if (layer.voice === Voice.Noise) {
      const source = ctx.createBufferSource();
      source.buffer = this.noise;
      filter.frequency.setValueAtTime(layer.from, start);
      filter.frequency.exponentialRampToValueAtTime(Math.max(20, layer.to), end);
      source.connect(filter);
      source.start(start, Math.random() * NOISE_SECONDS_SFX);
      source.stop(end);
      return;
    }
    const osc = ctx.createOscillator();
    osc.type = layer.voice;
    osc.frequency.setValueAtTime(layer.from, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, layer.to), end);
    osc.connect(filter);
    osc.start(start);
    osc.stop(end);
  }
}
