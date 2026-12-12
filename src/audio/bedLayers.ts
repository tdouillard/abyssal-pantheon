// Builds zone-bed layers (filtered noise or detuned drones) with optional filter sweeps and slow breathing.
import type { AmbientLayer } from '../data/audio';
import { dbToGain } from './buses';
import { AMBIENT, Voice } from './sounds';

const LFO_DEPTH = 0.6;
const LFO_SPREAD = 0.37;
const DEFAULT_Q = 1;
/** Slow drift of each drone's detune, in cents, so the chords shimmer instead of sitting still. */
const DRIFT = { hz: 0.05, cents: 2 } as const;

/** Uniform random number in [lo, hi). */
export function between(lo: number, hi: number): number {
  return lo + Math.random() * (hi - lo);
}

/** A slow LFO driving an AudioParam; each call gets its own rate so layers never lock together. */
export function modulate(ctx: AudioContext, param: AudioParam, hz: number, depth: number): OscillatorNode {
  const lfo = ctx.createOscillator();
  const amount = ctx.createGain();
  lfo.frequency.value = hz * (1 + LFO_SPREAD * Math.random());
  amount.gain.value = depth;
  lfo.connect(amount).connect(param);
  lfo.start();
  return lfo;
}

/** A looping noise source feeding `out`. */
export function loopNoise(ctx: AudioContext, noise: AudioBuffer, out: AudioNode): AudioBufferSourceNode {
  const source = ctx.createBufferSource();
  source.buffer = noise;
  source.loop = true;
  source.connect(out);
  source.start();
  return source;
}

/** Builds one layer into a zone group and returns every source it started (so they can be stopped). */
export function buildBedLayer(
  ctx: AudioContext,
  layer: AmbientLayer,
  group: AudioNode,
  noise: AudioBuffer,
): AudioScheduledSourceNode[] {
  const level = dbToGain(layer.gainDb);
  const gain = ctx.createGain();
  gain.gain.value = level;
  gain.connect(group);
  const sources: AudioScheduledSourceNode[] = [];
  let input: AudioNode = gain;
  if (layer.cutoffHz !== undefined) input = shapeFilter(ctx, layer, layer.cutoffHz, gain, sources);
  if (layer.voice === Voice.Noise) sources.push(loopNoise(ctx, noise, input));
  else drones(ctx, layer, input, sources);
  if (layer.lfoHz) sources.push(modulate(ctx, gain.gain, layer.lfoHz, level * LFO_DEPTH));
  return sources;
}

function shapeFilter(
  ctx: AudioContext,
  layer: AmbientLayer,
  cutoffHz: number,
  out: AudioNode,
  sources: AudioScheduledSourceNode[],
): BiquadFilterNode {
  const filter = ctx.createBiquadFilter();
  filter.type = layer.filter ?? 'lowpass';
  filter.frequency.value = cutoffHz;
  filter.Q.value = layer.q ?? DEFAULT_Q;
  filter.connect(out);
  if (layer.sweep) sources.push(modulate(ctx, filter.frequency, layer.sweep.hz, layer.sweep.depthHz));
  return filter;
}

function drones(ctx: AudioContext, layer: AmbientLayer, out: AudioNode, sources: AudioScheduledSourceNode[]): void {
  for (const hz of layer.hz) {
    for (const detune of [-AMBIENT.padDetune, AMBIENT.padDetune]) {
      const osc = ctx.createOscillator();
      osc.type = layer.voice === Voice.Noise ? Voice.Sine : layer.voice;
      osc.frequency.value = hz;
      osc.detune.value = detune;
      osc.connect(out);
      osc.start();
      sources.push(osc, modulate(ctx, osc.detune, DRIFT.hz, DRIFT.cents));
    }
  }
}
