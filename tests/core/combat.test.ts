import { describe, expect, it } from 'vitest';
import { DEFAULT_STATS } from '../../src/config/combat';
import { RuleKind, type BoardRule } from '../../src/core/content/world';
import { bossForecast } from '../../src/core/combat/bossForecast';
import { CombatSim } from '../../src/core/combat/sim';
import { EventKind, Team, type UnitSpec } from '../../src/core/combat/types';
import { BossId, UnitId } from '../../src/data/ids';
import type { Hex } from '../../src/utils/hex';
import { content } from '../helpers';

const NONE: BoardRule = { kind: RuleKind.None };

function spec(defId: string, team: Team, pos: Hex, star = 1, extra: Partial<UnitSpec> = {}): UnitSpec {
  const def = content.units.get(defId);
  return { defId, team, star, pos, stats: { ...DEFAULT_STATS, ...def.stats }, passives: [], ability: def.ability, immobile: def.immobile, ...extra };
}

function duel(seed: number, rule: BoardRule = NONE): CombatSim {
  return new CombatSim(
    {
      seed,
      rule,
      units: [
        spec(UnitId.ReefWarden, Team.Player, { col: 3, row: 4 }),
        spec(UnitId.TideAcolyte, Team.Player, { col: 2, row: 7 }),
        spec(UnitId.ReefCrab, Team.Enemy, { col: 3, row: 1 }),
        spec(UnitId.NeedleFish, Team.Enemy, { col: 4, row: 0 }),
      ],
    },
    content,
  );
}

describe('combat simulation', () => {
  it('is deterministic for a seed', () => {
    const a = duel(5).run();
    const b = duel(5).run();
    expect(a).toEqual(b);
  });

  it('always ends with a winner', () => {
    for (let seed = 0; seed < 10; seed++) expect([Team.Player, Team.Enemy]).toContain(duel(seed).run().winner);
  });

  it('lets a much stronger side win', () => {
    const sim = new CombatSim(
      {
        seed: 1,
        rule: NONE,
        units: [spec(UnitId.Krakenspawn, Team.Player, { col: 3, row: 4 }, 3), spec(UnitId.ReefCrab, Team.Enemy, { col: 3, row: 3 })],
      },
      content,
    );
    const result = sim.run();
    expect(result.winner).toBe(Team.Player);
    expect(result.deadPlayerUids).toEqual([]);
  });

  it('moves melee units toward targets out of range', () => {
    const sim = duel(2);
    const kinds = new Set<string>();
    for (let i = 0; i < 60; i++) sim.step().forEach((event) => kinds.add(event.kind));
    expect(kinds.has(EventKind.Move)).toBe(true);
    expect(kinds.has(EventKind.Attack)).toBe(true);
  });

  it('caps attack range in the Hadal Trench', () => {
    const sim = duel(3, { kind: RuleKind.RangeCap, range: 1 });
    const acolyte = sim.units.find((unit) => unit.defId === UnitId.TideAcolyte);
    for (let i = 0; i < 40; i++) sim.step();
    expect(acolyte?.pos.row).not.toBe(7);
  });

  it('raises fallen units as spirits in the Necropolis', () => {
    const sim = duel(4, { kind: RuleKind.Revive, unitId: UnitId.WeakSpirit });
    sim.run();
    expect(sim.units.some((unit) => unit.defId === UnitId.WeakSpirit)).toBe(true);
  });

  it('lets Tide Power fire only once', () => {
    const sim = duel(6);
    expect(sim.useTidePower()).toBe(true);
    expect(sim.useTidePower()).toBe(false);
  });
});

describe('boss fights', () => {
  function bossSim(playerId: string = UnitId.Krakenspawn, star = 3): CombatSim {
    const boss = content.bosses.get(BossId.Jormungandr);
    const parts = boss.parts.map((part) =>
      spec(part.unitId, Team.Enemy, { col: part.col, row: part.row }, 1, { partId: part.partId, isCore: part.core ?? false }),
    );
    return new CombatSim({ seed: 9, rule: NONE, boss, units: [...parts, spec(playerId, Team.Player, { col: 3, row: 4 }, star)] }, content);
  }

  it('starts in phase 0 and telegraphs hazards before they strike', () => {
    const sim = bossSim(UnitId.CoralColossus, 3);
    expect(sim.sim.boss?.phaseIndex).toBe(0);
    const events = Array.from({ length: 200 }, () => sim.step()).flat();
    const telegraph = events.findIndex((event) => event.kind === EventKind.Telegraph);
    const strike = events.findIndex((event) => event.kind === EventKind.Hazard);
    expect(telegraph).toBeGreaterThanOrEqual(0);
    expect(strike).toBeGreaterThan(telegraph);
  });

  it('changes phase as the core loses HP and dies with its core', () => {
    const sim = bossSim();
    const core = sim.units.find((unit) => unit.isCore);
    if (!core) throw new Error('no core');
    core.hp = core.stats.hp * 0.3;
    sim.step();
    expect(sim.sim.boss?.phaseIndex).toBe(2);
    core.hp = 1;
    sim.run();
    expect(sim.units.filter((unit) => unit.partId && unit.alive)).toHaveLength(0);
  });

  it('forecasts the next cast without changing the fight', () => {
    const a = bossSim(UnitId.CoralColossus, 3);
    const b = bossSim(UnitId.CoralColossus, 3);
    const first = bossForecast(a.sim);
    expect(first?.phaseCount).toBe(3);
    expect(first?.next?.telegraphed).toBe(false);
    expect(first?.next?.ticksLeft).toBeGreaterThan(0);
    let sawTelegraph = false;
    for (let i = 0; i < 200; i++) {
      a.step();
      const cast = bossForecast(a.sim)?.next;
      if (cast?.telegraphed) {
        sawTelegraph = true;
        expect(cast.hexes.length).toBeGreaterThan(0);
        expect(cast.ticksLeft).toBeLessThanOrEqual(cast.totalTicks);
      }
      b.step();
    }
    expect(sawTelegraph).toBe(true);
    expect(a.sim.rng.next()).toBe(b.sim.rng.next());
    expect(a.units.map((unit) => unit.hp)).toEqual(b.units.map((unit) => unit.hp));
  });

  it('wounds the core when a limb breaks', () => {
    const sim = bossSim();
    const core = sim.units.find((unit) => unit.isCore);
    const limb = sim.units.find((unit) => unit.partId && !unit.isCore);
    if (!core || !limb) throw new Error('missing parts');
    limb.hp = 1;
    const before = core.hp;
    while (limb.alive && !sim.result) sim.step();
    expect(core.hp).toBeLessThan(before);
  });
});
