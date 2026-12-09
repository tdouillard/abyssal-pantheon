// Builds the combat setup: resolves trait, item, augment and flag bonuses into unit specs.
import { BOARD, STAR_SCALE } from '../../config/balance';
import { DEFAULT_STATS, STORM_CURSE } from '../../config/combat';
import { hexKey, type Hex } from '../../utils/hex';
import type { Content } from '../content';
import { AugmentEffectKind } from '../content/augment';
import type { ModifierBundle, Passive } from '../content/effects';
import { applyMods, ModOp, StatKey, type StatMod, type Stats } from '../content/stats';
import { RunFlag } from '../content/story';
import { TraitScope } from '../content/trait';
import type { UnitDef } from '../content/unit';
import { WaveKind, type WaveDef, type WaveUnit } from '../content/wave';
import { RuleKind } from '../content/world';
import { Team, type CombatSetup, type UnitSpec } from '../combat/types';
import { traitStatuses, unitTraits } from '../traits';
import { roundInfo, waveFor, worldFor } from './route';
import type { RunState, UnitInstance } from './state';

function baseStats(def: UnitDef, star: number, hpScale = 1, damageScale = 1): Stats {
  const scale = STAR_SCALE[star] ?? 1;
  return {
    ...DEFAULT_STATS,
    ...def.stats,
    hp: Math.round(def.stats.hp * scale * hpScale),
    attackDamage: Math.round(def.stats.attackDamage * scale * damageScale),
    // Enemy abilities grow with the round too, not just their auto-attacks.
    abilityPower: DEFAULT_STATS.abilityPower * damageScale,
  };
}

/** Every modifier bundle that applies to one player unit this fight. */
function bundlesFor(state: RunState, content: Content, unit: UnitInstance): ModifierBundle[] {
  const traits = unitTraits(unit, content);
  const bundles: ModifierBundle[] = unit.items.map((id) => content.items.get(id));
  for (const status of traitStatuses(state, content)) {
    if (!status.tier) continue;
    if (status.tier.scope === TraitScope.Team || traits.includes(status.trait.id)) bundles.push(status.tier);
  }
  for (const id of state.augments) {
    for (const effect of content.augments.get(id).effects) {
      if (effect.kind === AugmentEffectKind.TeamBundle) bundles.push(effect.bundle);
      if (effect.kind === AugmentEffectKind.TraitBundle && traits.includes(effect.traitId)) bundles.push(effect.bundle);
    }
  }
  const carrier = state.flags[RunFlag.CarrierHaste];
  if (carrier && carrier.ref === String(unit.uid)) {
    bundles.push({ mods: [{ stat: StatKey.AttackSpeed, op: ModOp.Mul, value: carrier.value }] });
  }
  return bundles;
}

/** A player unit's stats before and after its items, traits and augments (for the profile window). */
export function unitSheet(state: RunState, content: Content, unit: UnitInstance): { base: Stats; final: Stats } {
  const base = baseStats(content.units.get(unit.defId), unit.star);
  return { base, final: applyMods(base, bundlesFor(state, content, unit).flatMap((bundle) => bundle.mods ?? [])) };
}

export function playerSpecs(state: RunState, content: Content): UnitSpec[] {
  return state.board.map(({ unit, col, row }) => {
    const def = content.units.get(unit.defId);
    const bundles = bundlesFor(state, content, unit);
    const mods: StatMod[] = bundles.flatMap((bundle) => bundle.mods ?? []);
    const passives: Passive[] = bundles.flatMap((bundle) => bundle.passives ?? []);
    return {
      defId: def.id,
      team: Team.Player,
      star: unit.star,
      pos: { col, row: BOARD.playerRows + row },
      stats: applyMods(baseStats(def, unit.star), mods),
      passives,
      ability: def.ability,
      sourceUid: unit.uid,
      itemIds: [...unit.items],
    };
  });
}

/** Mirror Lagoon: enemies take the flipped positions of the player's formation where they can. */
function mirrored(state: RunState, units: readonly WaveUnit[]): WaveUnit[] {
  const taken = new Set<string>();
  const targets: Hex[] = state.board.map((slot) => ({ col: slot.col, row: BOARD.playerRows - 1 - slot.row }));
  return units.map((unit, index) => {
    const target = targets[index];
    const pos = target && !taken.has(hexKey(target)) ? target : { col: unit.col, row: unit.row };
    taken.add(hexKey(pos));
    return { ...unit, col: pos.col, row: pos.row };
  });
}

function flagMods(state: RunState, isBoss: boolean): StatMod[] {
  const mods: StatMod[] = [];
  const haste = state.flags[RunFlag.EnemyAttackSpeed];
  if (haste) mods.push({ stat: StatKey.AttackSpeed, op: ModOp.Mul, value: haste.value });
  const bossHp = state.flags[RunFlag.BossHp];
  if (isBoss && bossHp) mods.push({ stat: StatKey.Hp, op: ModOp.Mul, value: bossHp.value });
  return mods;
}

/** Story flag: one more copy of the wave's first unit joins on a free front hex. */
function withExtraElite(state: RunState, wave: WaveDef): WaveUnit[] {
  const units = [...wave.units];
  const template = units[0];
  if (!state.flags[RunFlag.ExtraElite] || !template || wave.kind === WaveKind.Boss) return units;
  const used = new Set(units.map((unit) => hexKey(unit)));
  for (let col = 0; col < BOARD.cols; col++) {
    const pos = { col, row: BOARD.playerRows - 1 };
    if (!used.has(hexKey(pos))) return [...units, { ...template, ...pos, star: template.star + 1 }];
  }
  return units;
}

export function enemySpecs(state: RunState, content: Content): UnitSpec[] {
  const wave = waveFor(state, content);
  const world = worldFor(state, content);
  const round = roundInfo(content, state.roundIndex);
  const isBoss = wave.kind === WaveKind.Boss;
  const mods = flagMods(state, isBoss);
  const hpScale = round?.def.hpScale ?? 1;
  const damageScale = round?.def.damageScale ?? 1;
  const toSpec = (unit: WaveUnit, extra: Partial<UnitSpec> = {}): UnitSpec => {
    const def = content.units.get(unit.unitId);
    return {
      defId: def.id,
      team: Team.Enemy,
      star: unit.star,
      pos: { col: unit.col, row: unit.row },
      stats: applyMods(baseStats(def, unit.star, hpScale, damageScale), mods),
      passives: [],
      ability: def.ability,
      immobile: def.immobile,
      ...extra,
    };
  };
  const placed = world.rule.kind === RuleKind.Mirror && !isBoss ? mirrored(state, wave.units) : withExtraElite(state, wave);
  const specs = placed.map((unit) => toSpec(unit));
  const boss = wave.bossId ? content.bosses.get(wave.bossId) : undefined;
  const missing = state.flags[RunFlag.BossMissingPart]?.ref;
  for (const part of boss?.parts ?? []) {
    if (part.partId === missing) continue;
    specs.push(toSpec({ unitId: part.unitId, star: 1, col: part.col, row: part.row }, { partId: part.partId, isCore: part.core ?? false }));
  }
  return specs;
}

/** Everything the combat simulation needs for the current round. */
export function buildSetup(state: RunState, content: Content, seed: number): CombatSetup {
  const wave = waveFor(state, content);
  const haste = state.flags[RunFlag.BossHaste];
  return {
    seed,
    units: [...playerSpecs(state, content), ...enemySpecs(state, content)],
    rule: worldFor(state, content).rule,
    boss: wave.bossId ? content.bosses.get(wave.bossId) : undefined,
    bossHazardRate: haste ? 1 - haste.value : 1,
    extraHazards: state.flags[RunFlag.StormCurse] ? [STORM_CURSE] : [],
  };
}
