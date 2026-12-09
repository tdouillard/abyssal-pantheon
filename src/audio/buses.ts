// Bus graph, slider-to-dB mapping and duck bookkeeping. Ducks use their own gain nodes so they never overwrite a slider.
import { BUS_DEFAULT_DB, BusId, MIX, type DuckReason } from '../config/audio';
import type { Settings } from '../config/settings';

export interface DuckDepths {
  readonly music: number;
  readonly ambience: number;
}

/** Slider 0..1 to dB: squared, then 20*log10. Zero is silence (the floor). */
export function sliderToDb(slider: number): number {
  const v = Math.min(1, Math.max(0, slider));
  if (v === 0) return MIX.floorDb;
  return Math.max(MIX.floorDb, MIX.dbPerDecade * Math.log10(v ** MIX.sliderPower));
}

export function dbToGain(db: number): number {
  return db <= MIX.floorDb ? 0 : 10 ** (db / MIX.dbPerDecade);
}

/** Linear gain for a bus: its default trim plus the slider's dB. Zero slider is exactly 0. */
export function busGain(bus: BusId, slider: number): number {
  return slider <= 0 ? 0 : dbToGain(BUS_DEFAULT_DB[bus] + sliderToDb(slider));
}

/** Active ducks by reason. Each bus takes the deepest dip among them, so ducks never stack past it. */
export class DuckState {
  private active = new Map<DuckReason, DuckDepths>();

  set(reason: DuckReason, depths: DuckDepths | null): void {
    if (depths) this.active.set(reason, depths);
    else this.active.delete(reason);
  }

  has(reason: DuckReason): boolean {
    return this.active.has(reason);
  }

  resolve(): DuckDepths {
    let music = 0;
    let ambience = 0;
    for (const depths of this.active.values()) {
      music = Math.min(music, depths.music);
      ambience = Math.min(ambience, depths.ambience);
    }
    return { music, ambience };
  }
}

export const STORY_DUCK: DuckDepths = { music: MIX.storyDuckDb, ambience: MIX.storyDuckDb };

/** The node graph. Ambience and music pass through a duck node; ui and sfx are never ducked. */
export class Buses {
  readonly master: GainNode;
  readonly sfx: GainNode;
  readonly ui: GainNode;
  /** Ambience layers feed this low-pass, whose cutoff follows depth. */
  readonly ambienceFilter: BiquadFilterNode;
  /** Music-bus sources that should dip connect here; swells connect to `music` to stay audible mid-duck. */
  readonly musicDuck: GainNode;
  readonly music: GainNode;
  private readonly ambienceDuck: GainNode;
  private readonly ambience: GainNode;
  private readonly ducks = new DuckState();
  private readonly nodes: Record<BusId, GainNode>;

  constructor(private readonly ctx: AudioContext) {
    this.master = ctx.createGain();
    this.master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
    this.sfx = this.bus();
    this.ui = this.bus();
    this.music = this.bus();
    this.ambience = this.bus();
    this.musicDuck = ctx.createGain();
    this.musicDuck.connect(this.music);
    this.ambienceDuck = ctx.createGain();
    this.ambienceDuck.connect(this.ambience);
    this.ambienceFilter = ctx.createBiquadFilter();
    this.ambienceFilter.type = 'lowpass';
    this.ambienceFilter.Q.value = 0.5;
    this.ambienceFilter.connect(this.ambienceDuck);
    this.nodes = { master: this.master, music: this.music, ambience: this.ambience, sfx: this.sfx, ui: this.ui };
  }

  private bus(): GainNode {
    const node = this.ctx.createGain();
    node.connect(this.master);
    return node;
  }

  applySettings(settings: Settings): void {
    const sliders: Record<BusId, number> = {
      master: settings.masterVolume,
      music: settings.musicVolume,
      ambience: settings.ambienceVolume,
      sfx: settings.sfxVolume,
      ui: settings.sfxVolume,
    };
    const now = this.ctx.currentTime;
    for (const id of Object.values(BusId)) {
      this.nodes[id].gain.setTargetAtTime(busGain(id, sliders[id]), now, MIX.volumeSettleSeconds);
    }
  }

  /** Sets or clears one duck reason, then tweens both duck nodes to the deepest active dip. */
  setDuck(reason: DuckReason, depths: DuckDepths | null): void {
    const was = this.ducks.resolve();
    this.ducks.set(reason, depths);
    const now = this.ducks.resolve();
    const deeper = now.music < was.music || now.ambience < was.ambience;
    const time = deeper ? MIX.duckAttackSeconds : MIX.duckReleaseSeconds;
    const at = this.ctx.currentTime;
    this.musicDuck.gain.setTargetAtTime(dbToGain(now.music), at, time);
    this.ambienceDuck.gain.setTargetAtTime(dbToGain(now.ambience), at, time);
  }

  isDucked(reason: DuckReason): boolean {
    return this.ducks.has(reason);
  }
}
