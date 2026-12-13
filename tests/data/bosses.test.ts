// Tests for the alternate stage bosses (Scylla, Leviathan, Tiamat): data shape, text, fights and summons.
import { describe, expect, it } from 'vitest';
import { COMBAT, DEFAULT_STATS } from '../../src/config/combat';
import { CombatSim } from '../../src/core/combat/sim';
import { Team, type UnitSpec } from '../../src/core/combat/types';
import { UnitRole } from '../../src/core/content/unit';
import { RuleKind } from '../../src/core/content/world';
import { WaveKind } from '../../src/core/content/wave';
import { BossId, PartId, SpecialWaveId, UnitId } from '../../src/data/ids';
import { isMissing, text } from '../../src/i18n';
import { content } from '../helpers';

const ALTERNATE_BOSSES = [
  { bossId: BossId.Scylla, waveId: SpecialWaveId.BossScylla, phaseCount: 2 },
  { bossId: BossId.Leviathan, waveId: SpecialWaveId.BossLeviathan, phaseCount: 3 },
  { bossId: BossId.Tiamat, waveId: SpecialWaveId.BossTiamat, phaseCount: 3 },
] as const;

const STRONG_BOARD_COST = 4;
const PLAYER_STAR = 3;

function enemySpec(defId: string, col: number, row: number, partId?: string, isCore = false): UnitSpec {
  const def = content.units.get(defId);
  return { defId, team: Team.Enemy, star: 1, pos: { col, row }, stats: { ...DEFAULT_STATS, ...def.stats }, passives: [], ability: def.ability, immobile: def.immobile, partId, isCore };
}

function playerSpec(defId: string, col: number, row: number): UnitSpec {
  const def = content.units.get(defId);
  return { defId, team: Team.Player, star: PLAYER_STAR, pos: { col, row }, stats: { ...DEFAULT_STATS, ...def.stats }, passives: [], ability: def.ability, immobile: def.immobile };
}

/** Five of the most expensive shop units at three stars, on the player's front rows. */
function strongBoard(): UnitSpec[] {
  const ids = content.units
    .all()
    .filter((unit) => unit.role === UnitRole.Shop && unit.cost >= STRONG_BOARD_COST)
    .map((unit) => unit.id)
    .slice(0, 5);
  return ids.map((id, i) => playerSpec(id, i + 1, 4 + (i % 2)));
}

function bossSim(bossId: string): CombatSim {
  const boss = content.bosses.get(bossId);
  const parts = boss.parts.map((part) => enemySpec(part.unitId, part.col, part.row, part.partId, part.core ?? false));
  return new CombatSim({ seed: 11, rule: { kind: RuleKind.None }, boss, units: [...parts, ...strongBoard()] }, content);
}

describe('alternate stage bosses', () => {
  it.each(ALTERNATE_BOSSES)('$bossId has a boss wave that points at it', ({ bossId, waveId }) => {
    const wave = content.waves.get(waveId);
    expect(wave.kind).toBe(WaveKind.Boss);
    expect(wave.bossId).toBe(bossId);
  });

  it.each(ALTERNATE_BOSSES)('$bossId has one core, unique parts that all exist, and ordered phases', ({ bossId, phaseCount }) => {
    const boss = content.bosses.get(bossId);
    expect(boss.parts.filter((part) => part.core)).toHaveLength(1);
    const partIds = boss.parts.map((part) => part.partId);
    expect(new Set(partIds).size).toBe(partIds.length);
    boss.parts.forEach((part) => expect(content.units.has(part.unitId), part.unitId).toBe(true));
    expect(boss.phases).toHaveLength(phaseCount);
    expect(boss.phases[0]?.hpBelow).toBe(1);
    boss.phases.forEach((phase, i) => {
      if (i > 0) expect(phase.hpBelow).toBeLessThan(boss.phases[i - 1]?.hpBelow ?? 1);
    });
  });

  it.each(ALTERNATE_BOSSES)('$bossId has text for its name, phases, parts and hazards', ({ bossId }) => {
    const boss = content.bosses.get(bossId);
    expect(isMissing(text.boss(bossId))).toBe(false);
    boss.phases.forEach((_, i) => expect(isMissing(text.bossPhase(bossId, i)), `phase ${i}`).toBe(false));
    boss.parts.forEach((part) => expect(isMissing(text.bossPart(bossId, part.partId)), part.partId).toBe(false));
    boss.phases.flatMap((phase) => phase.hazards).forEach((hazard) => expect(isMissing(text.hazard(hazard.id)), hazard.id).toBe(false));
  });

  it.each(ALTERNATE_BOSSES)('$bossId fights a strong board to completion', ({ bossId }) => {
    const result = bossSim(bossId).run();
    expect(result.ticks).toBeGreaterThan(0);
    expect(result.ticks).toBeLessThan(COMBAT.maxTicks);
  });

  it('Scylla changes phase at 55% core HP and heads gain attack speed', () => {
    const sim = bossSim(BossId.Scylla);
    const core = sim.units.find((unit) => unit.isCore);
    if (!core) throw new Error('no core');
    core.hp = core.stats.hp * 0.5;
    sim.step();
    expect(sim.sim.boss?.phaseIndex).toBe(1);
    const head = sim.units.find((unit) => unit.partId === PartId.LeftHound);
    expect(head?.stats.attackSpeed).toBeGreaterThan(head?.baseStats.attackSpeed ?? Infinity);
  });

  it('Leviathan summons two remoras when it swallows the sea', () => {
    const sim = bossSim(BossId.Leviathan);
    const core = sim.units.find((unit) => unit.isCore);
    if (!core) throw new Error('no core');
    core.hp = core.stats.hp * 0.25;
    sim.step();
    expect(sim.sim.boss?.phaseIndex).toBe(2);
    expect(sim.units.filter((unit) => unit.defId === UnitId.Remora && unit.alive)).toHaveLength(2);
  });

  it('Tiamat summons two brine spawns in its chaos phase', () => {
    const sim = bossSim(BossId.Tiamat);
    const core = sim.units.find((unit) => unit.isCore);
    if (!core) throw new Error('no core');
    core.hp = core.stats.hp * 0.5;
    sim.step();
    expect(sim.sim.boss?.phaseIndex).toBe(1);
    expect(sim.units.filter((unit) => unit.defId === UnitId.BrineSpawn && unit.alive)).toHaveLength(2);
  });
});
