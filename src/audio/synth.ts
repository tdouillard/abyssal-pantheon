// Shared synthesis helpers: looping brown noise and one-shot layers (used by effects and boss swells).
import type { SwellStep } from '../data/audio';
import { AMBIENT, Voice, type Layer } from './sounds';
import { dbToGain } from './buses';

export const NOISE_SECONDS_SFX = 2;
/** Near-zero gain used as the start and end of every envelope (exponential ramps cannot reach 0). */
export const SILENT = 0.0001;
export const ATTACK = 0.01;
const MIN_HZ = 20;

/** Brown noise whose last half-second is crossfaded into its start, so the loop has no seam. */
export function makeNoiseBuffer(ctx: BaseAudioContext, seconds: number): AudioBuffer {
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

/** A swell recipe is a Layer with its level in dB. */
export function swellToLayers(steps: readonly SwellStep[]): Layer[] {
  return steps.map((s) => ({
    voice: s.voice,
    from: s.fromHz,
    to: s.toHz,
    seconds: s.seconds,
    gain: dbToGain(s.gainDb),
    cutoff: s.cutoffHz,
    ...(s.delay === undefined ? {} : { delay: s.delay }),
  }));
}

/** Plays one layer (a voice gliding between two pitches through a low-pass) into a bus. */
export function playLayer(ctx: AudioContext, layer: Layer, bus: AudioNode, noise: AudioBuffer | null): void {
  const start = ctx.currentTime + (layer.delay ?? 0);
  const end = start + layer.seconds;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = layer.cutoff;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(SILENT, start);
  gain.gain.exponentialRampToValueAtTime(layer.gain, start + (layer.attack ?? ATTACK));
  gain.gain.exponentialRampToValueAtTime(SILENT, end);
  filter.connect(gain).connect(bus);
  if (layer.voice === Voice.Noise) {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    filter.frequency.setValueAtTime(layer.from, start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(MIN_HZ, layer.to), end);
    source.connect(filter);
    source.start(start, Math.random() * NOISE_SECONDS_SFX);
    source.stop(end);
    return;
  }
  const osc = ctx.createOscillator();
  osc.type = layer.voice;
  osc.frequency.setValueAtTime(layer.from, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(MIN_HZ, layer.to), end);
  osc.connect(filter);
  osc.start(start);
  osc.stop(end);
}
