// Ship-cabin bed heard from inside the hull: wood creaks, rope strain, waves on the hull, wind, a bell and a clock.
import { between, loopNoise, modulate } from './bedLayers';
import { Voice, type Layer } from './sounds';
import { ATTACK, NOISE_SECONDS_SFX, SILENT, playLayer } from './synth';

export const CABIN = {
  fadeSeconds: 1.5,
  duckDb: -12,
  hullCutoffHz: 600,
  hullQ: 0.5,
  openCutoffHz: 20000,
  eventMinSeconds: 2.5,
  eventMaxSeconds: 7,
  /** Share of random events that are wood creaks; the rest of the roll goes to rope, then bells. */
  creakShare: 0.6,
  ropeShare: 0.25,
  tickSeconds: 1,
  tickGain: 0.012,
  bellGain: 0.03,
  wavesHz: 700,
  wavesGain: 0.05,
  wavesLfoHz: 0.12,
  wavesDepth: 0.8,
  windHz: 900,
  windQ: 8,
  windGain: 0.012,
  windSweepHz: 0.08,
  windSweepDepth: 300,
  creakSeconds: 0.7,
  creakFrom: 520,
  creakTo: 260,
  creakQ: 9,
  creakPeak: 0.07,
  ropeSeconds: 1.3,
  ropeFrom: 900,
  ropeTo: 1500,
  ropeQ: 12,
  ropePeak: 0.03,
} as const;

/** A short band-passed noise burst whose pitch bends from `from` to `to`, like timber under strain. */
interface NoiseHit {
  readonly from: number;
  readonly to: number;
  readonly q: number;
  readonly seconds: number;
  readonly peak: number;
}

const TICK: Layer = { voice: Voice.Triangle, from: 1800, to: 1700, seconds: 0.012, gain: CABIN.tickGain, cutoff: 3000 };

function bellLayers(): Layer[] {
  return [
    { voice: Voice.Sine, from: 1250, to: 1250, seconds: 3, gain: CABIN.bellGain, cutoff: 4000 },
    { voice: Voice.Sine, from: 2510, to: 2510, seconds: 1.6, gain: CABIN.bellGain * 0.4, cutoff: 5000 },
  ];
}

export class CabinAmbience {
  private readonly bus: GainNode;
  private on = false;
  private nextEvent = 0;
  private nextTick = 0;

  constructor(
    private readonly ctx: AudioContext,
    out: AudioNode,
    private readonly noise: AudioBuffer,
  ) {
    this.bus = ctx.createGain();
    this.bus.gain.value = SILENT;
    this.bus.connect(out);
    this.startBeds();
  }

  /** Fades the cabin layer in or out; the zone bed is ducked separately by the mixer. */
  setOn(on: boolean): void {
    this.on = on;
    const now = this.ctx.currentTime;
    this.bus.gain.setTargetAtTime(on ? 1 : SILENT, now, CABIN.fadeSeconds / 3);
    this.nextTick = now;
    this.nextEvent = now + CABIN.eventMinSeconds;
  }

  /** Called every frame: ticks the clock and fires one random creak, rope, or bell when due. */
  update(now: number): void {
    if (!this.on) return;
    if (now >= this.nextTick) {
      this.nextTick = now + CABIN.tickSeconds;
      playLayer(this.ctx, TICK, this.bus, this.noise);
    }
    if (now < this.nextEvent) return;
    this.nextEvent = now + between(CABIN.eventMinSeconds, CABIN.eventMaxSeconds);
    this.randomEvent();
  }

  private randomEvent(): void {
    const roll = Math.random();
    if (roll < CABIN.creakShare) this.noiseHit({ from: CABIN.creakFrom, to: CABIN.creakTo, q: CABIN.creakQ, seconds: CABIN.creakSeconds, peak: CABIN.creakPeak });
    else if (roll < CABIN.creakShare + CABIN.ropeShare) this.noiseHit({ from: CABIN.ropeFrom, to: CABIN.ropeTo, q: CABIN.ropeQ, seconds: CABIN.ropeSeconds, peak: CABIN.ropePeak });
    else for (const layer of bellLayers()) playLayer(this.ctx, layer, this.bus, this.noise);
  }

  /** Waves on the hull (filtered noise breathing slowly), then a wind whistle with a slow sweep. */
  private startBeds(): void {
    const ctx = this.ctx;
    const waves = ctx.createGain();
    waves.gain.value = CABIN.wavesGain;
    waves.connect(this.bus);
    const shore = ctx.createBiquadFilter();
    shore.frequency.value = CABIN.wavesHz;
    shore.connect(waves);
    loopNoise(ctx, this.noise, shore);
    modulate(ctx, waves.gain, CABIN.wavesLfoHz, CABIN.wavesGain * CABIN.wavesDepth);

    const wind = ctx.createBiquadFilter();
    wind.type = 'bandpass';
    wind.frequency.value = CABIN.windHz;
    wind.Q.value = CABIN.windQ;
    const windGain = ctx.createGain();
    windGain.gain.value = CABIN.windGain;
    wind.connect(windGain).connect(this.bus);
    modulate(ctx, wind.frequency, CABIN.windSweepHz, CABIN.windSweepDepth);
    loopNoise(ctx, this.noise, wind);
  }

  private noiseHit(hit: NoiseHit): void {
    const ctx = this.ctx;
    const start = ctx.currentTime;
    const end = start + hit.seconds;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = hit.q;
    band.frequency.setValueAtTime(hit.from, start);
    band.frequency.exponentialRampToValueAtTime(hit.to, end);
    const env = ctx.createGain();
    env.gain.setValueAtTime(SILENT, start);
    env.gain.exponentialRampToValueAtTime(hit.peak, start + ATTACK);
    env.gain.exponentialRampToValueAtTime(SILENT, end);
    band.connect(env).connect(this.bus);
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    source.connect(band);
    source.start(start, Math.random() * NOISE_SECONDS_SFX);
    source.stop(end);
  }
}
