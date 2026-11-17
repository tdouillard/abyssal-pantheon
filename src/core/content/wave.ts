// Waves, bosses, rounds and stages: the authored "opponent" of the run.
import type { Effect, TargetRule } from './effects';
import type { StatMod } from './stats';
import type { HazardDef } from './world';

export const WaveKind = { Wave: 'wave', Elite: 'elite', Boss: 'boss' } as const;
export type WaveKind = (typeof WaveKind)[keyof typeof WaveKind];

export interface WaveUnit {
  readonly unitId: string;
  readonly star: number;
  readonly col: number;
  /** Combat row 0 (back) to 3 (front line facing the player). */
  readonly row: number;
}

export interface DropDef {
  readonly gold?: number;
  readonly components?: number;
  readonly completed?: number;
}

export interface WaveDef {
  readonly id: string;
  readonly kind: WaveKind;
  readonly units: readonly WaveUnit[];
  readonly bossId?: string;
  readonly drops: DropDef;
}

export interface BossPart {
  readonly partId: string;
  readonly unitId: string;
  readonly col: number;
  readonly row: number;
  /** The boss dies when its core dies. */
  readonly core?: boolean;
}

export interface BossPhase {
  /** Phase starts when core HP falls to this fraction (1 = from the start). */
  readonly hpBelow: number;
  readonly onEnter: ReadonlyArray<{ target: TargetRule; effects: readonly Effect[] }>;
  readonly hazards: readonly HazardDef[];
  /** Permanent mods applied to every living part when the phase starts. */
  readonly partMods?: readonly StatMod[];
}

/** Text lives at `boss.<id>.name`, `boss.<id>.phase.<n>` and `boss.<id>.part.<partId>`. */
export interface BossDef {
  readonly id: string;
  readonly parts: readonly BossPart[];
  readonly phases: readonly BossPhase[];
  /** Fraction of core max HP dealt to the core when a non-core part breaks. */
  readonly partBreakDamage: number;
  readonly color: string;
  readonly accent: string;
}

export const InterludeKind = { Augment: 'augment', Drift: 'drift' } as const;
export type InterludeKind = (typeof InterludeKind)[keyof typeof InterludeKind];

export interface RoundDef {
  /** Candidate waves; the run seed picks one. */
  readonly waveIds: readonly string[];
  readonly interlude?: InterludeKind;
  /** Multipliers applied to enemy HP and damage, tuned with the balance simulator. */
  readonly hpScale: number;
  readonly damageScale: number;
}

export interface StageSegment {
  /** Index of the first round (within the stage) that uses this segment's world. */
  readonly fromRound: number;
  readonly worldPool: readonly string[];
}

export interface StageDef {
  readonly id: string;
  readonly rounds: readonly RoundDef[];
  readonly segments: readonly StageSegment[];
}
