// Shared voice helpers: click-free envelopes, oscillators, filters, vibrato and node teardown.
const SILENT = 0.0001;
const VIBRATO_TYPE: OscillatorType = 'sine';

/** Attack from silence to `peak`, hold for `seconds`, then release to silence. Returns the release end time. */
export function shapeGain(
  param: AudioParam,
  when: number,
  peak: number,
  attack: number,
  seconds: number,
  release: number,
): number {
  const hold = Math.max(when + attack, when + seconds);
  param.setValueAtTime(0, when);
  param.linearRampToValueAtTime(peak, when + attack);
  param.setValueAtTime(peak, hold);
  param.linearRampToValueAtTime(0, hold + release);
  return hold + release;
}

/** Short attack then an exponential fall to silence. Returns the end time. */
export function decayGain(param: AudioParam, when: number, peak: number, attack: number, decay: number): number {
  const end = when + attack + decay;
  param.setValueAtTime(0, when);
  param.linearRampToValueAtTime(peak, when + attack);
  param.exponentialRampToValueAtTime(SILENT, end);
  return end;
}

/** Oscillator (not started) with a fixed frequency and detune in cents. */
export function makeOsc(ctx: AudioContext, type: OscillatorType, freq: number, detuneCents = 0): OscillatorNode {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.value = freq;
  osc.detune.value = detuneCents;
  return osc;
}

/** Several detuned oscillators of one type, all feeding `dest`. */
export function oscStack(
  ctx: AudioContext,
  type: OscillatorType,
  freq: number,
  detunes: readonly number[],
  dest: AudioNode,
): OscillatorNode[] {
  return detunes.map((cents) => {
    const osc = makeOsc(ctx, type, freq, cents);
    osc.connect(dest);
    return osc;
  });
}

export function lowpass(ctx: AudioContext, hz: number, q = 0.7): BiquadFilterNode {
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = hz;
  filter.Q.value = q;
  return filter;
}

export function highpass(ctx: AudioContext, hz: number): BiquadFilterNode {
  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = hz;
  return filter;
}

export function bandpass(ctx: AudioContext, hz: number, q: number): BiquadFilterNode {
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = hz;
  filter.Q.value = q;
  return filter;
}

/** A sine LFO scaled by `depth` into each target param. Starts and stops itself; returns its nodes for teardown. */
export function vibrato(
  ctx: AudioContext,
  rateHz: number,
  depth: number,
  targets: readonly AudioParam[],
  when: number,
  end: number,
): AudioNode[] {
  const lfo = ctx.createOscillator();
  lfo.type = VIBRATO_TYPE;
  lfo.frequency.value = rateHz;
  const scale = ctx.createGain();
  scale.gain.value = depth;
  lfo.connect(scale);
  for (const target of targets) scale.connect(target);
  lfo.start(when);
  lfo.stop(end);
  return [lfo, scale];
}

/** Starts and stops sources together, and disconnects `teardown` nodes once they have ended. */
export function startSources(
  sources: readonly AudioScheduledSourceNode[],
  when: number,
  end: number,
  teardown: readonly AudioNode[],
): void {
  for (const source of sources) {
    source.start(when);
    source.stop(end);
    source.onended = () => teardown.forEach((node) => node.disconnect());
  }
}

/** A looping buffer source (not started), for breath, cymbal and drum noise. */
export function loopNoise(ctx: BaseAudioContext, buffer: AudioBuffer): AudioBufferSourceNode {
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  return source;
}

/** Plain white noise, shared by all voices that need it. */
export function makeWhiteNoise(ctx: BaseAudioContext, seconds: number): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}
