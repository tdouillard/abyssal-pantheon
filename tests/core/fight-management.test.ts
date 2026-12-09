import { describe, expect, it } from 'vitest';
import { Team } from '../../src/core/combat/types';
import { Zone, type SlotRef } from '../../src/core/roster';
import { Phase, type UnitInstance } from '../../src/core/run/state';
import { UnitId } from '../../src/data/ids';
import { benchUnit, planRun } from '../helpers';

const BOARD_SPOT: SlotRef = { zone: Zone.Board, col: 3, row: 1 };
const OTHER_SPOT: SlotRef = { zone: Zone.Board, col: 4, row: 1 };

/** A run whose fight has started with one unit on the board and a second one on the bench. */
function fightingRun() {
  const run = planRun();
  const fighter = benchUnit(run, UnitId.ReefWarden);
  expect(run.move(benchSlotOf(run.state.bench, fighter), BOARD_SPOT).ok).toBe(true);
  const reserve = benchUnit(run, UnitId.TideAcolyte);
  const sim = run.startCombat();
  if (!sim) throw new Error('fight did not start');
  return { run, fighter, reserve, sim, slotOf: (unit: UnitInstance): SlotRef => benchSlotOf(run.state.bench, unit) };
}

function benchSlotOf(bench: ReadonlyArray<UnitInstance | null>, unit: UnitInstance): SlotRef {
  return { zone: Zone.Bench, index: bench.findIndex((entry) => entry?.uid === unit.uid) };
}

describe('shopping and rearranging during a fight', () => {
  it('buys, rerolls and buys XP while the fight runs', () => {
    const { run } = fightingRun();
    expect(run.state.phase).toBe(Phase.Combat);
    const gold = run.state.gold;
    expect(run.buy(0).ok).toBe(true);
    expect(run.reroll().ok).toBe(true);
    expect(run.buyXp().ok).toBe(true);
    expect(run.state.gold).toBeLessThan(gold);
    expect(run.state.phase).toBe(Phase.Combat);
  });

  it('moves units between board and bench without changing the running fight', () => {
    const { run, fighter, reserve, sim, slotOf } = fightingRun();
    const fighting = (): number[] => sim.units.filter((unit) => unit.team === Team.Player).map((unit) => unit.sourceUid ?? -1);
    expect(fighting()).toEqual([fighter.uid]);

    // The fighter goes to the bench; the reserve takes its hex.
    expect(run.move(BOARD_SPOT, slotOf(reserve)).ok).toBe(true);
    expect(run.state.board[0]?.unit.uid).toBe(reserve.uid);
    expect(run.state.bench.some((unit) => unit?.uid === fighter.uid)).toBe(true);
    expect(fighting()).toEqual([fighter.uid]);
  });

  it('applies the new formation to the next round', () => {
    const { run, reserve, sim, slotOf } = fightingRun();
    run.move(BOARD_SPOT, slotOf(reserve));
    run.finishCombat(sim.run());
    run.state.hull = 100;
    run.next();
    expect(run.state.board.map((slot) => slot.unit.uid)).toEqual([reserve.uid]);
  });

  it('still respects the unit cap and keeps selling to the plan phase', () => {
    const { run, fighter, reserve, slotOf } = fightingRun();
    run.state.level = 1;
    expect(run.move(slotOf(reserve), OTHER_SPOT)).toEqual({ ok: false, reason: 'boardFull' });
    expect(run.sell(fighter.uid)).toEqual({ ok: false, reason: 'wrongPhase' });
  });

  it('refuses everything once the run has ended', () => {
    const { run } = fightingRun();
    run.state.phase = Phase.Ended;
    expect(run.buy(0)).toEqual({ ok: false, reason: 'wrongPhase' });
    expect(run.move(BOARD_SPOT, { zone: Zone.Bench, index: 5 })).toEqual({ ok: false, reason: 'wrongPhase' });
  });
});
