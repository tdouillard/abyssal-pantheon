// Shop: shared unit pool, level-based odds, buy, sell, reroll and lock.
import { BOARD, COPIES_PER_STAR, ECONOMY, MERGE, POOL_COPIES, SHOP_ODDS } from '../config/balance';
import type { Rng } from '../utils/rng';
import type { Content } from './content';
import { RunFlag } from './content/story';
import { UnitRole, type UnitDef } from './content/unit';
import { addGold } from './economy';
import { addToBench, mergeAll, removeUnit } from './roster';
import { fail, FailReason, OK, ownedUnits, Phase, type CommandResult, type RunState } from './run/state';

/** Shop units the player may see, given their meta unlocks. */
export function shopUnits(content: Content, unlocked: readonly string[]): UnitDef[] {
  return content.units
    .all()
    .filter((unit) => unit.role === UnitRole.Shop && (!unit.unlockId || unlocked.includes(unit.unlockId)));
}

export function createPool(content: Content, unlocked: readonly string[]): Record<string, number> {
  const pool: Record<string, number> = {};
  for (const unit of shopUnits(content, unlocked)) pool[unit.id] = POOL_COPIES[unit.cost] ?? 0;
  return pool;
}

function rollCost(level: number, rng: Rng): number {
  const odds = SHOP_ODDS[level] ?? SHOP_ODDS[SHOP_ODDS.length - 1] ?? [1];
  return rng.weighted(odds) + 1;
}

/** Picks one unit of a cost, weighted by copies left. Falls back to cheaper tiers when a tier is empty. */
function rollUnit(state: RunState, content: Content, cost: number, rng: Rng): string | null {
  for (let tier = cost; tier >= 1; tier--) {
    const candidates = Object.keys(state.pool).filter(
      (id) => content.units.get(id).cost === tier && (state.pool[id] ?? 0) > 0,
    );
    if (candidates.length > 0) {
      const index = rng.weighted(candidates.map((id) => state.pool[id] ?? 0));
      return candidates[index] ?? null;
    }
  }
  return null;
}

/** Refills every shop slot. Shown units stay in the pool until bought. */
export function rollShop(state: RunState, content: Content, rng: Rng): void {
  state.shop.slots = Array.from({ length: BOARD.shopSize }, () =>
    rollUnit(state, content, rollCost(state.level, rng), rng),
  );
}

/** Price of a unit, including any story surcharge on its trait. */
export function unitPrice(state: RunState, content: Content, unitId: string): number {
  const def = content.units.get(unitId);
  const penalty = state.flags[RunFlag.TraitCostPenalty];
  const surcharge = penalty && penalty.ref && def.traits.includes(penalty.ref) ? penalty.value : 0;
  return def.cost + surcharge;
}

/** A full bench still accepts a purchase that completes a merge at once. */
function completesMerge(state: RunState, unitId: string): boolean {
  const copies = ownedUnits(state).filter((unit) => unit.defId === unitId && unit.star === 1).length;
  return copies >= MERGE.copiesToMerge - 1;
}

export function buyUnit(state: RunState, content: Content, slot: number): CommandResult {
  if (state.phase !== Phase.Plan) return fail(FailReason.WrongPhase);
  const unitId = state.shop.slots[slot];
  if (!unitId) return fail(FailReason.EmptySlot);
  const price = unitPrice(state, content, unitId);
  if (state.gold < price) return fail(FailReason.NoGold);
  const benchFull = state.bench.every((entry) => entry !== null);
  if (benchFull && !completesMerge(state, unitId)) return fail(FailReason.BenchFull);
  state.gold -= price;
  state.shop.slots[slot] = null;
  state.pool[unitId] = Math.max(0, (state.pool[unitId] ?? 0) - 1);
  const unit = { uid: state.nextUid++, defId: unitId, star: 1, items: [] };
  if (benchFull) mergeAll(state, unit);
  else {
    addToBench(state, unit);
    mergeAll(state);
  }
  return OK;
}

/** Gold returned for selling: full value at 1 star, one less for merged units above cost 1. */
export function sellValue(content: Content, defId: string, star: number): number {
  const def = content.units.get(defId);
  const value = Math.max(1, def.cost) * (COPIES_PER_STAR[star] ?? 1);
  return star > 1 && def.cost > 1 ? value - 1 : value;
}

export function sellUnit(state: RunState, content: Content, uid: number): CommandResult {
  if (state.phase !== Phase.Plan) return fail(FailReason.WrongPhase);
  const unit = removeUnit(state, uid);
  if (!unit) return fail(FailReason.Invalid);
  addGold(state, sellValue(content, unit.defId, unit.star));
  if (unit.defId in state.pool) state.pool[unit.defId] = (state.pool[unit.defId] ?? 0) + (COPIES_PER_STAR[unit.star] ?? 1);
  state.inventory.push(...unit.items);
  return OK;
}

export function reroll(state: RunState, content: Content, rng: Rng): CommandResult {
  if (state.phase !== Phase.Plan) return fail(FailReason.WrongPhase);
  if (state.shop.freeRerolls > 0) state.shop.freeRerolls -= 1;
  else if (state.gold < ECONOMY.rerollCost) return fail(FailReason.NoGold);
  else state.gold -= ECONOMY.rerollCost;
  rollShop(state, content, rng);
  return OK;
}

export function toggleLock(state: RunState): CommandResult {
  state.shop.locked = !state.shop.locked;
  return OK;
}
