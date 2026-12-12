// Zone beds, life one-shots and the ship-cabin mode. Beds and life pass a hull filter that the cabin closes.
import { ZONE_AMBIENCE, type ZoneAmbience } from '../data/audio';
import { BIOME_AMBIENCE, BIOME_LIFE } from '../data/audioBiomes';
import { BiomeId, biomeOf } from '../data/biomes';
import { buildBedLayer } from './bedLayers';
import { dbToGain } from './buses';
import { CABIN, CabinAmbience } from './cabinAmbience';
import { LifeScheduler, type LifeProfile } from './life';
import { AMBIENT, Voice } from './sounds';
import { SILENT } from './synth';

const FILTER_RAMP = 0.6;
const STOP_MARGIN = 0.2;
const WHALE_JITTER = [0.75, 0.5] as const;
const WHALE_PEAK = 0.35;
const WHALE_RISE = 1.35;
const WHALE_FALL = 0.8;

interface ActiveZone {
  readonly id: string;
  readonly group: GainNode;
  readonly sources: AudioScheduledSourceNode[];
}

/** Picks a zone's bed: a hand-tuned override if one exists, otherwise its biome's bed. */
export function ambienceFor(worldId: string): ZoneAmbience {
  return ZONE_AMBIENCE.find((zone) => zone.worldId === worldId) ?? BIOME_AMBIENCE[biomeOf(worldId)];
}

/** A world's life sounds follow its biome. */
export function lifeFor(worldId: string): LifeProfile {
  return BIOME_LIFE[biomeOf(worldId)];
}

/** Depth 0..1 to the ambience low-pass cutoff in Hz: deeper is duller. */
export function depthCutoff(depth: number): number {
  const d = Math.min(1, Math.max(0, depth));
  return AMBIENT.surfaceCutoff + (AMBIENT.deepCutoff - AMBIENT.surfaceCutoff) * d;
}

export class AmbienceMixer {
  private current: ActiveZone | null = null;
  private zone: ZoneAmbience = BIOME_AMBIENCE[BiomeId.Shallows];
  private nextWhale = 0;
  /** Zone beds, life sounds and the whale echo all feed this bus; the cabin ducks it. */
  private readonly bed: GainNode;
  private readonly hull: BiquadFilterNode;
  private readonly echo: DelayNode;
  private readonly life: LifeScheduler;
  private readonly cabin: CabinAmbience;

  constructor(
    private readonly ctx: AudioContext,
    private readonly out: BiquadFilterNode,
    private readonly noise: AudioBuffer,
  ) {
    this.bed = ctx.createGain();
    this.hull = ctx.createBiquadFilter();
    this.hull.frequency.value = CABIN.openCutoffHz;
    this.hull.Q.value = CABIN.hullQ;
    this.bed.connect(this.hull).connect(out);
    this.echo = this.makeEcho();
    this.life = new LifeScheduler(ctx, this.bed, noise);
    this.cabin = new CabinAmbience(ctx, out, noise);
  }

  /** Crossfades to a world's bed and life (a no-op if it is already playing) and darkens the low-pass with depth. */
  setZone(worldId: string, depth: number): void {
    this.out.frequency.setTargetAtTime(depthCutoff(depth), this.ctx.currentTime, FILTER_RAMP);
    if (this.current?.id === worldId) return;
    this.zone = ambienceFor(worldId);
    const now = this.ctx.currentTime;
    this.retire(this.current, now, this.zone.crossfadeSeconds);
    this.current = this.build(worldId, this.zone, now);
    this.life.setProfile(lifeFor(worldId));
    this.scheduleWhale(now);
  }

  /** Cabin mode: the bed ducks and darkens as if heard through the hull, and the cabin layer fades in. */
  setCabin(on: boolean): void {
    const now = this.ctx.currentTime;
    const fade = CABIN.fadeSeconds / 3;
    this.bed.gain.setTargetAtTime(on ? dbToGain(CABIN.duckDb) : 1, now, fade);
    this.hull.frequency.setTargetAtTime(on ? CABIN.hullCutoffHz : CABIN.openCutoffHz, now, fade);
    this.cabin.setOn(on);
  }

  /** Called every frame: schedules life sounds, cabin events and whale calls when due. */
  update(): void {
    const now = this.ctx.currentTime;
    this.life.update(now);
    this.cabin.update(now);
    const whale = this.zone.whale;
    if (!whale || now < this.nextWhale) return;
    this.scheduleWhale(now);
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
    group.connect(this.bed);
    const sources: AudioScheduledSourceNode[] = [];
    for (const layer of zone.layers) sources.push(...buildBedLayer(this.ctx, layer, group, this.noise));
    return { id, group, sources };
  }

  private makeEcho(): DelayNode {
    const delay = this.ctx.createDelay(1);
    delay.delayTime.value = AMBIENT.echoSeconds;
    const feedback = this.ctx.createGain();
    feedback.gain.value = AMBIENT.echoFeedback;
    delay.connect(feedback).connect(delay);
    delay.connect(this.bed);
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
