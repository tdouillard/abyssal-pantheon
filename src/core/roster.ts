// Bench and board management: placement, swapping, the unit cap and 3-to-1 merging.
import { BOARD, MERGE } from '../config/balance';
import type { Content } from './content';
import { AugmentEffectKind } from './content/augment';
import { augmentSum } from './economy';
import {
  canManage,
  fail,
  FailReason,
  OK,
  ownedUnits,
  Phase,
  type BoardSlot,
  type CommandResult,
  type RunState,
  type UnitInstance,
} from './run/state';

export const Zone = { Bench: 'bench', Board: 'board' } as const;
export type Zone = (typeof Zone)[keyof typeof Zone];

export type SlotRef =
  | { zone: typeof Zone.Bench; index: number }
  | { zone: typeof Zone.Board; col: number; row: number };

/** Units allowed on the board: one per level, plus augment slots. */
export function unitCap(state: RunState, content: Content): number {
  return state.level + augmentSum(state, content, AugmentEffectKind.BoardSlots);
}

function validRef(ref: SlotRef): boolean {
  if (ref.zone === Zone.Bench) return ref.index >= 0 && ref.index < BOARD.benchSize;
  return ref.col >= 0 && ref.col < BOARD.cols && ref.row >= 0 && ref.row < BOARD.playerRows;
}

function boardSlotAt(state: RunState, col: number, row: number): BoardSlot | undefined {
  return state.board.find((slot) => slot.col === col && slot.row === row);
}

export function unitAt(state: RunState, ref: SlotRef): UnitInstance | null {
  if (ref.zone === Zone.Bench) return state.bench[ref.index] ?? null;
  return boardSlotAt(state, ref.col, ref.row)?.unit ?? null;
}

function setAt(state: RunState, ref: SlotRef, unit: UnitInstance | null): void {
  if (ref.zone === Zone.Bench) {
    state.bench[ref.index] = unit;
    return;
  }
  state.board = state.board.filter((slot) => slot.col !== ref.col || slot.row !== ref.row);
  if (unit) state.board.push({ unit, col: ref.col, row: ref.row });
}

/** Moves a unit, swapping with whatever occupies the destination. */
export function moveUnit(state: RunState, content: Content, from: SlotRef, to: SlotRef): CommandResult {
  if (!canManage(state) && state.phase !== Phase.Choice) return fail(FailReason.WrongPhase);
  if (!validRef(from) || !validRef(to)) return fail(FailReason.Invalid);
  const moving = unitAt(state, from);
  if (!moving) return fail(FailReason.EmptySlot);
  const displaced = unitAt(state, to);
  const addsToBoard = from.zone === Zone.Bench && to.zone === Zone.Board && !displaced;
  if (addsToBoard && state.board.length >= unitCap(state, content)) return fail(FailReason.BoardFull);
  setAt(state, from, displaced);
  setAt(state, to, moving);
  return OK;
}

/** Puts a unit in the first free bench slot. Returns false when the bench is full. */
export function addToBench(state: RunState, unit: UnitInstance): boolean {
  const index = state.bench.indexOf(null);
  if (index < 0) return false;
  state.bench[index] = unit;
  return true;
}

/** Removes a unit from wherever it is and returns it. */
export function removeUnit(state: RunState, uid: number): UnitInstance | null {
  const benchIndex = state.bench.findIndex((unit) => unit?.uid === uid);
  if (benchIndex >= 0) {
    const unit = state.bench[benchIndex] ?? null;
    state.bench[benchIndex] = null;
    return unit;
  }
  const slot = state.board.find((entry) => entry.unit.uid === uid);
  if (!slot) return null;
  state.board = state.board.filter((entry) => entry !== slot);
  return slot.unit;
}

/** Merges one group of three and returns the upgraded unit, or null when no group exists. */
function mergeOnce(state: RunState, loose: UnitInstance[]): UnitInstance | null {
  const units = [...ownedUnits(state), ...loose];
  for (const keeper of units) {
    if (keeper.star >= MERGE.maxStar) continue;
    const group = units.filter((unit) => unit.defId === keeper.defId && unit.star === keeper.star);
    if (group.length < MERGE.copiesToMerge) continue;
    const consumed = group.slice(1, MERGE.copiesToMerge);
    for (const unit of consumed) {
      if (!removeUnit(state, unit.uid)) loose.splice(loose.indexOf(unit), 1);
    }
    const items = [keeper, ...consumed].flatMap((unit) => unit.items);
    keeper.items = items.slice(0, BOARD.maxItemsPerUnit);
    state.inventory.push(...items.slice(BOARD.maxItemsPerUnit));
    keeper.star += 1;
    return keeper;
  }
  return null;
}

/**
 * Applies every available merge. `incoming` is a unit not yet placed (bought with a full bench);
 * it is consumed by the merge it completes.
 */
export function mergeAll(state: RunState, incoming?: UnitInstance): UnitInstance[] {
  const loose = incoming ? [incoming] : [];
  const upgraded: UnitInstance[] = [];
  for (let merged = mergeOnce(state, loose); merged; merged = mergeOnce(state, loose)) upgraded.push(merged);
  // An incoming unit that kept the merge (was first in order) must land somewhere.
  for (const unit of loose) addToBench(state, unit);
  return upgraded;
}

/** Sends board units beyond the cap back to the bench (used after story changes). */
export function enforceCap(state: RunState, content: Content): void {
  while (state.board.length > unitCap(state, content)) {
    const slot = state.board[state.board.length - 1];
    if (!slot || !addToBench(state, slot.unit)) return;
    state.board.pop();
  }
}
