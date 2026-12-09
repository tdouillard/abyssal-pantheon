// Team plan: default rows, centre-out filling, the cap, swaps, trait counts and old-save loading.
import { describe, expect, it } from 'vitest';
import { PLAN } from '../../src/config/plan';
import { Archetype, UnitRole, type UnitDef } from '../../src/core/content/unit';
import { addToPlan, clearPlan, movePlanSlot, planTraitCounts, plannedDefIds, removeFromPlan } from '../../src/core/plan';
import { FailReason, Phase } from '../../src/core/run/state';
import { runSchema } from '../../src/platform/schemas';
import { content, planRun } from '../helpers';

const shop = content.units.all().filter((unit) => unit.role === UnitRole.Shop);

function unitWithArchetype(archetype: string): UnitDef {
  const found = shop.find((unit) => unit.archetype === archetype);
  if (!found) throw new Error(`no shop unit of archetype ${archetype}`);
  return found;
}

describe('team plan placement', () => {
  it('puts each archetype on its default row', () => {
    const run = planRun();
    const expected: Array<[string, number]> = [
      [Archetype.Tank, 0],
      [Archetype.Bruiser, 0],
      [Archetype.Fighter, 1],
      [Archetype.Support, 2],
      [Archetype.Marksman, 3],
      [Archetype.Mage, 3],
    ];
    for (const [archetype, row] of expected) {
      const unit = unitWithArchetype(archetype);
      expect(addToPlan(run.state, content, unit.id).ok).toBe(true);
      expect(run.state.plan.find((slot) => slot.defId === unit.id)?.row).toBe(row);
    }
  });

  it('fills the centre column first, then outwards', () => {
    const run = planRun();
    const tanks = shop.filter((unit) => unit.archetype === Archetype.Tank).slice(0, 3);
    for (const unit of tanks) addToPlan(run.state, content, unit.id);
    const cols = tanks.map((unit) => run.state.plan.find((slot) => slot.defId === unit.id)?.col);
    expect(cols).toEqual([3, 2, 4]);
  });

  it('moves to the nearest free row when the preferred row is full', () => {
    const run = planRun();
    const tanks = shop.filter((unit) => unit.archetype === Archetype.Tank);
    for (let i = 0; i < PLAN.columnOrder.length; i++) addToPlan(run.state, content, tanks[i]!.id);
    const overflow = tanks[PLAN.columnOrder.length]!;
    expect(addToPlan(run.state, content, overflow.id).ok).toBe(true);
    expect(run.state.plan.find((slot) => slot.defId === overflow.id)?.row).toBe(1);
  });

  it('refuses duplicates and unknown or non-shop units', () => {
    const run = planRun();
    const unit = shop[0]!;
    addToPlan(run.state, content, unit.id);
    expect(addToPlan(run.state, content, unit.id)).toEqual({ ok: false, reason: FailReason.Invalid });
    const enemy = content.units.all().find((entry) => entry.role !== UnitRole.Shop);
    if (enemy) expect(addToPlan(run.state, content, enemy.id)).toEqual({ ok: false, reason: FailReason.Invalid });
    expect(addToPlan(run.state, content, 'nope')).toEqual({ ok: false, reason: FailReason.Invalid });
  });
});

describe('team plan limits and edits', () => {
  it('caps the plan at the end-game board size', () => {
    const run = planRun();
    expect(PLAN.cap).toBe(9);
    for (let i = 0; i < PLAN.cap; i++) expect(addToPlan(run.state, content, shop[i]!.id).ok).toBe(true);
    expect(addToPlan(run.state, content, shop[PLAN.cap]!.id)).toEqual({ ok: false, reason: FailReason.BoardFull });
    expect(plannedDefIds(run.state).size).toBe(PLAN.cap);
  });

  it('moves into an empty spot and swaps with an occupied one', () => {
    const run = planRun();
    const [a, b] = shop;
    addToPlan(run.state, content, a!.id);
    addToPlan(run.state, content, b!.id);
    const before = run.state.plan.map((slot) => ({ ...slot }));
    const posA = before.find((slot) => slot.defId === a!.id)!;
    const posB = before.find((slot) => slot.defId === b!.id)!;
    expect(movePlanSlot(run.state, a!.id, 0, 0).ok).toBe(true);
    expect(run.state.plan.find((slot) => slot.defId === a!.id)).toMatchObject({ col: 0, row: 0 });
    expect(movePlanSlot(run.state, a!.id, posB.col, posB.row).ok).toBe(true);
    expect(run.state.plan.find((slot) => slot.defId === a!.id)).toMatchObject({ col: posB.col, row: posB.row });
    expect(run.state.plan.find((slot) => slot.defId === b!.id)).toMatchObject({ col: 0, row: 0 });
    expect(posA.defId).toBe(a!.id);
  });

  it('rejects moves off the board and removal of unplanned units', () => {
    const run = planRun();
    addToPlan(run.state, content, shop[0]!.id);
    expect(movePlanSlot(run.state, shop[0]!.id, 7, 0).ok).toBe(false);
    expect(movePlanSlot(run.state, shop[1]!.id, 0, 0).ok).toBe(false);
    expect(removeFromPlan(run.state, shop[1]!.id).ok).toBe(false);
    expect(removeFromPlan(run.state, shop[0]!.id).ok).toBe(true);
    expect(run.state.plan).toHaveLength(0);
  });

  it('is editable in any phase and clears in one step', () => {
    const run = planRun();
    run.state.phase = Phase.Combat;
    expect(run.planAdd(shop[0]!.id).ok).toBe(true);
    expect(run.planMove(shop[0]!.id, 1, 2).ok).toBe(true);
    expect(clearPlan(run.state).ok).toBe(true);
    expect(run.state.plan).toEqual([]);
  });
});

describe('team plan traits', () => {
  it('counts each unit once and lists every trait', () => {
    const run = planRun();
    const first = shop[0]!;
    const sharedTrait = first.traits[0]!;
    addToPlan(run.state, content, first.id);
    addToPlan(run.state, content, first.id);
    const statuses = planTraitCounts(run.state, content);
    expect(statuses).toHaveLength(content.traits.all().length);
    expect(statuses.find((status) => status.trait.id === sharedTrait)?.count).toBe(1);
  });

  it('reports the reached tier from the trait thresholds', () => {
    const run = planRun();
    const trait = content.traits.all().find((entry) => entry.tiers.length > 0)!;
    const holders = shop.filter((unit) => unit.traits.includes(trait.id)).slice(0, trait.tiers[0]!.count);
    for (const unit of holders) addToPlan(run.state, content, unit.id);
    const status = planTraitCounts(run.state, content).find((entry) => entry.trait.id === trait.id)!;
    expect(status.count).toBe(holders.length);
    expect(status.tierIndex).toBe(0);
    expect(status.nextCount).toBe(trait.tiers[1]?.count ?? null);
  });
});

describe('team plan saves', () => {
  it('loads an old save without a plan as an empty plan', () => {
    const run = planRun();
    addToPlan(run.state, content, shop[0]!.id);
    const json = JSON.parse(JSON.stringify(run.state)) as Record<string, unknown>;
    delete json.plan;
    const parsed = runSchema.parse(json);
    expect(parsed.plan).toEqual([]);
  });

  it('keeps the plan through a save round trip', () => {
    const run = planRun();
    addToPlan(run.state, content, shop[0]!.id);
    const parsed = runSchema.parse(JSON.parse(JSON.stringify(run.state)));
    expect(parsed.plan).toEqual(run.state.plan);
  });
});
