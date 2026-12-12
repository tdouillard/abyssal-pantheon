// Random one-shot life sounds (bubbles, creaks, bells, thunder) scheduled per biome and panned across the stereo field.
import { between } from './bedLayers';
import { playLayer } from './synth';
import { Voice, type Layer } from './sounds';

export const LifeKind = {
  Gull: 'gull',
  Lapping: 'lapping',
  Bubbles: 'bubbles',
  DolphinClick: 'dolphinClick',
  DolphinWhistle: 'dolphinWhistle',
  WreckCreak: 'wreckCreak',
  StoneGrind: 'stoneGrind',
  TempleBell: 'templeBell',
  DeepGroan: 'deepGroan',
  SonarPing: 'sonarPing',
  LavaRumble: 'lavaRumble',
  IceCrack: 'iceCrack',
  Thunder: 'thunder',
  WindGust: 'windGust',
} as const;
export type LifeKind = (typeof LifeKind)[keyof typeof LifeKind];

export interface LifeProfile {
  readonly minSeconds: number;
  readonly maxSeconds: number;
  readonly kinds: readonly LifeKind[];
}

const LIFE = { panRange: 0.8, maxLive: 8 } as const;

const tone = (voice: Voice, from: number, to: number, seconds: number, gain: number, cutoff: number, delay = 0): Layer => ({
  voice,
  from,
  to,
  seconds,
  gain,
  cutoff,
  delay,
});

function bubbles(): Layer[] {
  const count = 2 + Math.floor(Math.random() * 3);
  const layers: Layer[] = [];
  for (let i = 0; i < count; i++) {
    const base = between(300, 700);
    layers.push(tone(Voice.Sine, base, base * 2.5, 0.09, 0.04, 3000, i * between(0.12, 0.22)));
  }
  return layers;
}

function dolphinClick(): Layer[] {
  const count = 4 + Math.floor(Math.random() * 3);
  const layers: Layer[] = [];
  for (let i = 0; i < count; i++) layers.push(tone(Voice.Sine, between(2800, 3600), 3000, 0.012, 0.03, 5000, i * 0.025));
  return layers;
}

const dolphinWhistle = (): Layer[] => {
  const base = between(1100, 1300);
  return [tone(Voice.Sine, base, base * 2, 0.5, 0.03, 4000), tone(Voice.Sine, base * 2, base * 1.25, 0.35, 0.025, 4000, 0.5)];
};

const gull = (): Layer[] => {
  const base = between(1500, 1900);
  return [tone(Voice.Sine, base, base * 1.45, 0.3, 0.025, 3500), tone(Voice.Sine, base * 1.45, base * 1.1, 0.22, 0.02, 3500, 0.32)];
};

const lapping = (): Layer[] => [
  { voice: Voice.Noise, from: 500, to: 300, seconds: 1.8, gain: 0.06, cutoff: 900, attack: 0.5 },
  { voice: Voice.Noise, from: 420, to: 260, seconds: 1.4, gain: 0.035, cutoff: 700, delay: 0.7, attack: 0.4 },
];

const wreckCreak = (): Layer[] => [
  tone(Voice.Triangle, 150, 210, 0.9, 0.05, 700),
  tone(Voice.Triangle, 120, 90, 0.7, 0.03, 500, 0.5),
  { voice: Voice.Noise, from: 400, to: 200, seconds: 0.5, gain: 0.02, cutoff: 500, delay: 0.1 },
];

const stoneGrind = (): Layer[] => [
  { voice: Voice.Noise, from: 1200, to: 700, seconds: 1, gain: 0.04, cutoff: 1500, attack: 0.3 },
  { voice: Voice.Noise, from: 800, to: 500, seconds: 1.2, gain: 0.03, cutoff: 1100, delay: 0.6, attack: 0.3 },
];

/** A struck bell: the fundamental plus the inharmonic partials that give it its ring. */
const templeBell = (): Layer[] => {
  const hz = between(370, 420);
  return [tone(Voice.Sine, hz, hz, 4.5, 0.05, 2000), tone(Voice.Sine, hz * 2.76, hz * 2.76, 3, 0.02, 3000), tone(Voice.Sine, hz * 5.4, hz * 5.4, 1.5, 0.01, 3000)];
};

const deepGroan = (): Layer[] => [
  tone(Voice.Sine, 55, 38, 2.6, 0.08, 220),
  tone(Voice.Triangle, 82, 60, 2.4, 0.04, 300, 0.2),
];

/** A ping and its two echoes, fading as they go, so the sounder reads as far away. */
const sonarPing = (): Layer[] => {
  const hz = between(1000, 1200);
  return [tone(Voice.Sine, hz, hz, 0.12, 0.04, 4000), tone(Voice.Sine, hz, hz, 0.12, 0.02, 4000, 0.4), tone(Voice.Sine, hz, hz, 0.12, 0.01, 4000, 0.8)];
};

const lavaRumble = (): Layer[] => [
  { voice: Voice.Noise, from: 260, to: 180, seconds: 3, gain: 0.08, cutoff: 400, attack: 1 },
  tone(Voice.Sine, 48, 40, 3, 0.05, 200),
];

const iceCrack = (): Layer[] => [
  { voice: Voice.Noise, from: 3000, to: 1500, seconds: 0.08, gain: 0.06, cutoff: 4000 },
  tone(Voice.Sine, 1800, 600, 0.2, 0.02, 3000, 0.02),
];

const thunder = (): Layer[] => [
  { voice: Voice.Noise, from: 500, to: 120, seconds: 4, gain: 0.14, cutoff: 600, attack: 0.8 },
  { voice: Voice.Noise, from: 300, to: 90, seconds: 3, gain: 0.1, cutoff: 400, delay: 0.6, attack: 0.5 },
];

const windGust = (): Layer[] => [
  { voice: Voice.Noise, from: 300, to: 900, seconds: 2.5, gain: 0.05, cutoff: 1100, attack: 1 },
  { voice: Voice.Noise, from: 900, to: 300, seconds: 2, gain: 0.04, cutoff: 900, delay: 1.8, attack: 1 },
];

/** Each recipe returns layers relative to the moment it starts; pitch varies on every call. */
export const LIFE_RECIPES: Readonly<Record<LifeKind, () => Layer[]>> = {
  [LifeKind.Gull]: gull,
  [LifeKind.Lapping]: lapping,
  [LifeKind.Bubbles]: bubbles,
  [LifeKind.DolphinClick]: dolphinClick,
  [LifeKind.DolphinWhistle]: dolphinWhistle,
  [LifeKind.WreckCreak]: wreckCreak,
  [LifeKind.StoneGrind]: stoneGrind,
  [LifeKind.TempleBell]: templeBell,
  [LifeKind.DeepGroan]: deepGroan,
  [LifeKind.SonarPing]: sonarPing,
  [LifeKind.LavaRumble]: lavaRumble,
  [LifeKind.IceCrack]: iceCrack,
  [LifeKind.Thunder]: thunder,
  [LifeKind.WindGust]: windGust,
};

interface LiveSound {
  readonly gain: GainNode;
  readonly pan: StereoPannerNode;
  readonly until: number;
}

/** Picks a random event from a biome's profile, once per random gap, into a panned strip. */
export class LifeScheduler {
  private profile: LifeProfile | null = null;
  private next = 0;
  private live: LiveSound[] = [];

  constructor(
    private readonly ctx: AudioContext,
    private readonly dest: AudioNode,
    private readonly noise: AudioBuffer,
  ) {}

  /** Swaps in a biome's events; the first one arrives after a random gap. */
  setProfile(profile: LifeProfile | null): void {
    this.profile = profile;
    this.schedule(this.ctx.currentTime);
  }

  /** Called every frame: fires one event when it is due and frees finished strips. */
  update(now: number): void {
    this.prune(now);
    const profile = this.profile;
    if (!profile || now < this.next) return;
    this.schedule(now);
    if (this.live.length >= LIFE.maxLive) return;
    const kind = profile.kinds[Math.floor(Math.random() * profile.kinds.length)];
    if (kind) this.fire(kind, now);
  }

  private schedule(now: number): void {
    this.next = this.profile ? now + between(this.profile.minSeconds, this.profile.maxSeconds) : now;
  }

  private fire(kind: LifeKind, now: number): void {
    const strip = this.strip();
    let until = now;
    for (const layer of LIFE_RECIPES[kind]()) {
      playLayer(this.ctx, layer, strip.gain, this.noise);
      until = Math.max(until, now + (layer.delay ?? 0) + layer.seconds);
    }
    this.live.push({ ...strip, until });
  }

  private strip(): { gain: GainNode; pan: StereoPannerNode } {
    const gain = this.ctx.createGain();
    const pan = this.ctx.createStereoPanner();
    pan.pan.value = between(-LIFE.panRange, LIFE.panRange);
    gain.connect(pan).connect(this.dest);
    return { gain, pan };
  }

  private prune(now: number): void {
    this.live = this.live.filter((sound) => {
      if (sound.until > now) return true;
      sound.gain.disconnect();
      sound.pan.disconnect();
      return false;
    });
  }
}
