// Team plan: the units the player wants on the next board, with default rows by archetype.
// The plan is a preview only; it is editable in every phase and never changes the live board.
import { BOARD } from '../config/balance';
import { PLAN, PLAN_ROW } from '../config/plan';
import type { Content } from './content';
import { UnitRole, type UnitDef } from './content/unit';
import { statusesFromCounts, type TraitStatus } from './traits';
import { fail, FailReason, OK, type CommandResult, type RunState } from './run/state';

export interface PlanSlot {
  defId: string;
  col: number;
  row: number;
}

/** Definition ids already in the plan. A unit counts once however many times it is listed. */
export function plannedDefIds(state: RunState): ReadonlySet<string> {
  return new Set(state.plan.map((slot) => slot.defId));
}

function slotAt(state: RunState, col: number, row: number): PlanSlot | undefined {
  return state.plan.find((slot) => slot.col === col && slot.row === row);
}

function inBoard(col: number, row: number): boolean {
  return col >= 0 && col < BOARD.cols && row >= 0 && row < BOARD.playerRows;
}

function preferredRow(def: UnitDef): number {
  return PLAN_ROW[def.archetype ?? ''] ?? PLAN.fallbackRow;
}

/** Free spot nearest the preferred row, centre columns first. Null when the whole board is full. */
function defaultSpot(state: RunState, preferred: number): { col: number; row: number } | null {
  for (let distance = 0; distance < BOARD.playerRows; distance++) {
    for (const row of [preferred - distance, preferred + distance]) {
      if (row < 0 || row >= BOARD.playerRows) continue;
      const col = PLAN.columnOrder.find((candidate) => !slotAt(state, candidate, row));
      if (col !== undefined) return { col, row };
    }
  }
  return null;
}

/** Adds a shop unit at its archetype's default row. Fails when the plan is full or the unit is already in it. */
export function addToPlan(state: RunState, content: Content, defId: string): CommandResult {
  if (!content.units.has(defId)) return fail(FailReason.Invalid);
  const def = content.units.get(defId);
  if (def.role !== UnitRole.Shop || plannedDefIds(state).has(defId)) return fail(FailReason.Invalid);
  if (state.plan.length >= PLAN.cap) return fail(FailReason.BoardFull);
  const spot = defaultSpot(state, preferredRow(def));
  if (!spot) return fail(FailReason.BoardFull);
  state.plan.push({ defId, ...spot });
  return OK;
}

/** Takes a unit out of the plan. */
export function removeFromPlan(state: RunState, defId: string): CommandResult {
  const index = state.plan.findIndex((slot) => slot.defId === defId);
  if (index < 0) return fail(FailReason.Invalid);
  state.plan.splice(index, 1);
  return OK;
}

/** Moves a planned unit to an empty spot, or swaps it with the unit already there. */
export function movePlanSlot(state: RunState, defId: string, col: number, row: number): CommandResult {
  if (!inBoard(col, row)) return fail(FailReason.Invalid);
  const me = state.plan.find((slot) => slot.defId === defId);
  if (!me) return fail(FailReason.Invalid);
  const other = slotAt(state, col, row);
  if (other && other !== me) {
    other.col = me.col;
    other.row = me.row;
  }
  me.col = col;
  me.row = row;
  return OK;
}

/** Empties the plan. */
export function clearPlan(state: RunState): CommandResult {
  state.plan = [];
  return OK;
}

/** Replaces the plan with the units on the live board, keeping their spots. Duplicates and non-shop units are skipped. */
export function loadBoardIntoPlan(state: RunState, content: Content): CommandResult {
  const slots: PlanSlot[] = [];
  for (const { unit, col, row } of state.board) {
    const def = content.units.get(unit.defId);
    if (def.role !== UnitRole.Shop || slots.some((slot) => slot.defId === unit.defId) || slots.length >= PLAN.cap) continue;
    slots.push({ defId: unit.defId, col, row });
  }
  state.plan = slots;
  return OK;
}

/** Trait tiers the plan would activate: every trait listed (count 0 when unused), unique units counted once. */
export function planTraitCounts(state: RunState, content: Content): TraitStatus[] {
  const counts = new Map<string, number>(content.traits.all().map((trait) => [trait.id, 0]));
  for (const defId of plannedDefIds(state)) {
    for (const trait of content.units.get(defId).traits) counts.set(trait, (counts.get(trait) ?? 0) + 1);
  }
  return statusesFromCounts(counts, content);
}
