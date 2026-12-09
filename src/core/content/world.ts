// World definition: palette tokens for the painted background plus one board rule.
import type { Effect } from './effects';
import type { StatMod } from './stats';

export const Motif = {
  Coral: 'coral',
  Kelp: 'kelp',
  Ruins: 'ruins',
  Jelly: 'jelly',
  Spires: 'spires',
  Vents: 'vents',
  Ice: 'ice',
  Bones: 'bones',
  Ship: 'ship',
  Pyramid: 'pyramid',
  Tentacle: 'tentacle',
} as const;
export type Motif = (typeof Motif)[keyof typeof Motif];

/** Special hexes a world scatters on the board. Behaviour lives in core/combat/features.ts. */
export const FeatureKind = {
  Kelp: 'kelp',
  Pillar: 'pillar',
  Glow: 'glow',
  Gear: 'gear',
  Wreck: 'wreck',
  Treasure: 'treasure',
  Brine: 'brine',
} as const;
export type FeatureKind = (typeof FeatureKind)[keyof typeof FeatureKind];

export const HazardPattern = { Random: 'random', Marked: 'marked', Row: 'row', Column: 'column', Densest: 'densest' } as const;
export type HazardPattern = (typeof HazardPattern)[keyof typeof HazardPattern];

export const HazardSide = { Both: 'both', Player: 'player' } as const;
export type HazardSide = (typeof HazardSide)[keyof typeof HazardSide];

/** A telegraphed strike on hexes: announced, then resolved `telegraphTicks` later. */
export interface HazardDef {
  readonly id: string;
  readonly everyTicks: number;
  readonly telegraphTicks: number;
  readonly pattern: HazardPattern;
  readonly count: number;
  readonly side: HazardSide;
  readonly effects: readonly Effect[];
}

export const RuleKind = {
  None: 'none',
  Features: 'features',
  Hazard: 'hazard',
  RangeCap: 'rangeCap',
  FirstHit: 'firstHit',
  Revive: 'revive',
  RowLanes: 'rowLanes',
  HealLowest: 'healLowest',
  Mirror: 'mirror',
  GlobalMods: 'globalMods',
  Charm: 'charm',
} as const;
export type RuleKind = (typeof RuleKind)[keyof typeof RuleKind];

export type BoardRule =
  | { kind: typeof RuleKind.None }
  | { kind: typeof RuleKind.Features; feature: FeatureKind; count: number; value: number }
  | { kind: typeof RuleKind.Hazard; hazard: HazardDef }
  | { kind: typeof RuleKind.RangeCap; range: number }
  | { kind: typeof RuleKind.FirstHit; effects: readonly Effect[] }
  | { kind: typeof RuleKind.Revive; unitId: string }
  | { kind: typeof RuleKind.RowLanes; moveSpeedBonus: number }
  | { kind: typeof RuleKind.HealLowest; everyTicks: number; pctMaxHp: number }
  | { kind: typeof RuleKind.Mirror }
  | { kind: typeof RuleKind.GlobalMods; mods: readonly StatMod[] }
  | { kind: typeof RuleKind.Charm; everyTicks: number; durationTicks: number };

export interface WorldPalette {
  readonly top: string;
  readonly mid: string;
  readonly base: string;
  readonly accentA: string;
  readonly accentB: string;
}

/** Per-zone colour grade (tints for shadows, mids and highlights) and the colour of the depth fog bands. */
export interface WorldGrade {
  readonly lift: string;
  readonly gamma: string;
  readonly gain: string;
  readonly fog: string;
}

/** Text lives at i18n keys `world.<id>.name|style|mood|rule`. */
export interface WorldDef {
  readonly id: string;
  readonly palette: WorldPalette;
  readonly grade: WorldGrade;
  readonly motif: Motif;
  readonly rule: BoardRule;
  /** 0 (surface) to 1 (deepest). Drives audio low-pass and haze strength. */
  readonly depth: number;
  /** Hidden Mythic Realm, reached only through stories. */
  readonly realm?: boolean;
}
