// Zone drone layers that crossfade when the world changes, plus rare echoed whale calls.
import { DEFAULT_AMBIENCE, ZONE_AMBIENCE, type AmbientLayer, type ZoneAmbience } from '../data/audio';
import { dbToGain } from './buses';
import { AMBIENT, Voice } from './sounds';

const SILENT = 0.0001;
const FILTER_RAMP = 0.6;
const STOP_MARGIN = 0.2;
const LFO_DEPTH = 0.6;
const LFO_SPREAD = 0.37;
const WHALE_JITTER = [0.75, 0.5] as const;
const WHALE_PEAK = 0.35;
const WHALE_RISE = 1.35;
const WHALE_FALL = 0.8;

interface ActiveZone {
  readonly id: string;
  readonly group: GainNode;
  readonly sources: AudioScheduledSourceNode[];
}

/** Picks a zone's recipe, falling back to the generic bed. */
export function ambienceFor(worldId: string): ZoneAmbience {
  return ZONE_AMBIENCE.find((zone) => zone.worldId === worldId) ?? DEFAULT_AMBIENCE;
}

/** Depth 0..1 to the ambience low-pass cutoff in Hz: deeper is duller. */
export function depthCutoff(depth: number): number {
  const d = Math.min(1, Math.max(0, depth));
  return AMBIENT.surfaceCutoff + (AMBIENT.deepCutoff - AMBIENT.surfaceCutoff) * d;
}

export class AmbienceMixer {
  private current: ActiveZone | null = null;
  private zone: ZoneAmbience = DEFAULT_AMBIENCE;
  private nextWhale = 0;
  private readonly echo: DelayNode;

  constructor(
    private readonly ctx: AudioContext,
    private readonly out: BiquadFilterNode,
    private readonly noise: AudioBuffer,
  ) {
    this.echo = this.makeEcho();
  }

  /** Crossfades to a world's layers (a no-op if it is already playing) and darkens the low-pass with depth. */
  setZone(worldId: string, depth: number): void {
    this.out.frequency.setTargetAtTime(depthCutoff(depth), this.ctx.currentTime, FILTER_RAMP);
    if (this.current?.id === worldId) return;
    this.zone = ambienceFor(worldId);
    const now = this.ctx.currentTime;
    this.retire(this.current, now, this.zone.crossfadeSeconds);
    this.current = this.build(worldId, this.zone, now);
    this.scheduleWhale(now);
  }

  /** Called every frame: fires a whale call when one is due. */
  update(): void {
    const whale = this.zone.whale;
    if (!whale || this.ctx.currentTime < this.nextWhale) return;
    this.scheduleWhale(this.ctx.currentTime);
    this.whaleCall(whale.hz);
  }

  private scheduleWhale(now: number): void {
    const every = this.zone.whale?.everySeconds ?? Infinity;
    this.nextWhale = now + every * (WHALE_JITTER[0] + Math.random() * WHALE_JITTER[1]);
  }

  private retire(zone: ActiveZone | null, now: number, fade: number): void {
    if (!zone) return;
    zone.group.gain.setTargetAtTime(0, now, fade / 3);
    for (const source of zone.sources) source.stop(now + fade + STOP_MARGIN);
  }

  private build(id: string, zone: ZoneAmbience, now: number): ActiveZone {
    const group = this.ctx.createGain();
    group.gain.setValueAtTime(SILENT, now);
    group.gain.linearRampToValueAtTime(1, now + zone.crossfadeSeconds);
    group.connect(this.out);
    const sources: AudioScheduledSourceNode[] = [];
    for (const layer of zone.layers) sources.push(...this.buildLayer(layer, group));
    return { id, group, sources };
  }

  private buildLayer(layer: AmbientLayer, group: GainNode): AudioScheduledSourceNode[] {
    const ctx = this.ctx;
    const level = dbToGain(layer.gainDb);
    const gain = ctx.createGain();
    gain.gain.value = level;
    let input: AudioNode = gain;
    if (layer.cutoffHz) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = layer.cutoffHz;
      filter.connect(gain);
      input = filter;
    }
    gain.connect(group);
    const sources = layer.voice === Voice.Noise ? [this.noiseSource(input)] : this.tones(layer, input);
    if (layer.lfoHz) sources.push(this.breathe(gain, level, layer.lfoHz));
    return sources;
  }

  private noiseSource(out: AudioNode): AudioScheduledSourceNode {
    const source = this.ctx.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    source.connect(out);
    source.start();
    return source;
  }

  private tones(layer: AmbientLayer, out: AudioNode): AudioScheduledSourceNode[] {
    const sources: AudioScheduledSourceNode[] = [];
    for (const hz of layer.hz) {
      for (const detune of [-AMBIENT.padDetune, AMBIENT.padDetune]) {
        const osc = this.ctx.createOscillator();
        osc.type = layer.voice === Voice.Noise ? Voice.Sine : layer.voice;
        osc.frequency.value = hz;
        osc.detune.value = detune;
        osc.connect(out);
        osc.start();
        sources.push(osc);
      }
    }
    return sources;
  }

  /** Slow gain LFO so the drone breathes. */
  private breathe(gain: GainNode, level: number, hz: number): OscillatorNode {
    const lfo = this.ctx.createOscillator();
    const depth = this.ctx.createGain();
    lfo.frequency.value = hz * (1 + LFO_SPREAD * Math.random());
    depth.gain.value = level * LFO_DEPTH;
    lfo.connect(depth).connect(gain.gain);
    lfo.start();
    return lfo;
  }

  private makeEcho(): DelayNode {
    const delay = this.ctx.createDelay(1);
    delay.delayTime.value = AMBIENT.echoSeconds;
    const feedback = this.ctx.createGain();
    feedback.gain.value = AMBIENT.echoFeedback;
    delay.connect(feedback).connect(delay);
    delay.connect(this.out);
    return delay;
  }

  /** A slow rising-then-falling call with vibrato, sent through the echo so it sounds far away. */
  private whaleCall(base: number): void {
    const ctx = this.ctx;
    const start = ctx.currentTime;
    const end = start + AMBIENT.whaleSeconds;
    const osc = ctx.createOscillator();
    osc.type = Voice.Sine;
    osc.frequency.setValueAtTime(base, start);
    osc.frequency.linearRampToValueAtTime(base * WHALE_RISE, start + AMBIENT.whaleSeconds * 0.4);
    osc.frequency.linearRampToValueAtTime(base * WHALE_FALL, end);
    const vibrato = ctx.createOscillator();
    const vibratoDepth = ctx.createGain();
    vibrato.frequency.value = AMBIENT.whaleVibratoHz;
    vibratoDepth.gain.value = AMBIENT.whaleVibratoDepth;
    vibrato.connect(vibratoDepth).connect(osc.frequency);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(SILENT, start);
    gain.gain.linearRampToValueAtTime(AMBIENT.whaleGain, start + AMBIENT.whaleSeconds * WHALE_PEAK);
    gain.gain.linearRampToValueAtTime(SILENT, end);
    osc.connect(gain).connect(this.echo);
    osc.start(start);
    vibrato.start(start);
    osc.stop(end);
    vibrato.stop(end);
  }
}
