// Tests that the combat setup carries each player unit's item ids into the fight.
import { describe, expect, it } from 'vitest';
import { Team } from '../../src/core/combat/types';
import { Zone } from '../../src/core/roster';
import { ComponentId, UnitId } from '../../src/data/ids';
import { benchUnit, planRun } from '../helpers';

describe('combat loadout', () => {
  it('gives a player unit the item ids it carries into the fight', () => {
    const run = planRun();
    const unit = benchUnit(run, UnitId.ReefWarden, 1, [ComponentId.Plate]);
    expect(run.move({ zone: Zone.Bench, index: run.state.bench.indexOf(unit) }, { zone: Zone.Board, col: 3, row: 1 }).ok).toBe(true);
    const sim = run.startCombat();
    if (!sim) throw new Error('fight did not start');
    expect(sim.units.find((entry) => entry.sourceUid === unit.uid)?.itemIds).toEqual([ComponentId.Plate]);
  });

  it('gives enemy units no item ids', () => {
    const run = planRun();
    const sim = run.startCombat();
    if (!sim) throw new Error('fight did not start');
    const enemies = sim.units.filter((entry) => entry.team === Team.Enemy);
    expect(enemies.length).toBeGreaterThan(0);
    expect(enemies.every((entry) => entry.itemIds.length === 0)).toBe(true);
  });
});
