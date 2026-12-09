// Item inventory: equipping, and combining two components into a completed item.
import { BOARD } from '../config/balance';
import type { Rng } from '../utils/rng';
import type { Content } from './content';
import type { ItemDef } from './content/item';
import { canManage, fail, FailReason, OK, ownedUnits, type CommandResult, type RunState, type UnitInstance } from './run/state';

function ownedUnit(state: RunState, uid: number): UnitInstance | undefined {
  return ownedUnits(state).find((owned) => owned.uid === uid);
}

export function isComponent(item: ItemDef): boolean {
  return !item.recipe && !item.special && !item.emblemTrait;
}

export function components(content: Content): ItemDef[] {
  return content.items.all().filter(isComponent);
}

export function completedItems(content: Content): ItemDef[] {
  return content.items.all().filter((item) => item.recipe !== undefined);
}

/** Finds the completed item built from two components, in either order. */
export function findRecipe(content: Content, a: string, b: string): ItemDef | undefined {
  return completedItems(content).find(
    (item) => (item.recipe?.[0] === a && item.recipe[1] === b) || (item.recipe?.[0] === b && item.recipe[1] === a),
  );
}

export const ForgeKind = { Equip: 'equip', Combine: 'combine' } as const;
export type ForgeKind = (typeof ForgeKind)[keyof typeof ForgeKind];

/** What a drop would do, computed before it happens so the UI can preview it. */
export type ForgePreview =
  | { ok: true; kind: ForgeKind; result: string; inputs: readonly string[]; slot: number }
  | { ok: false; reason: FailReason };

/** Previews equipping inventory item `inventoryIndex` on unit `uid` (combining with a held component when a recipe exists). */
export function previewEquip(state: RunState, content: Content, inventoryIndex: number, uid: number): ForgePreview {
  const itemId = state.inventory[inventoryIndex];
  const unit = ownedUnit(state, uid);
  if (!itemId || !unit) return { ok: false, reason: FailReason.Invalid };
  if (isComponent(content.items.get(itemId))) {
    const slot = unit.items.findIndex((held) => isComponent(content.items.get(held)) && findRecipe(content, held, itemId));
    const held = unit.items[slot];
    const recipe = held ? findRecipe(content, held, itemId) : undefined;
    if (held && recipe) return { ok: true, kind: ForgeKind.Combine, result: recipe.id, inputs: [held, itemId], slot };
  }
  if (unit.items.length >= BOARD.maxItemsPerUnit) return { ok: false, reason: FailReason.ItemsFull };
  return { ok: true, kind: ForgeKind.Equip, result: itemId, inputs: [itemId], slot: unit.items.length };
}

/** Moves an inventory item onto a unit, combining with a held component when a recipe exists. */
export function equipItem(state: RunState, content: Content, inventoryIndex: number, uid: number): CommandResult {
  const preview = previewEquip(state, content, inventoryIndex, uid);
  const unit = ownedUnit(state, uid);
  if (!preview.ok || !unit) return fail(preview.ok ? FailReason.Invalid : preview.reason);
  unit.items[preview.slot] = preview.result;
  state.inventory.splice(inventoryIndex, 1);
  return OK;
}

/** Takes the item at `slot` off a unit and returns it to the inventory. */
export function unequipItem(state: RunState, uid: number, slot: number): CommandResult {
  if (!canManage(state)) return fail(FailReason.WrongPhase);
  const unit = ownedUnit(state, uid);
  const itemId = unit?.items[slot];
  if (!unit || !itemId) return fail(FailReason.Invalid);
  unit.items.splice(slot, 1);
  state.inventory.push(itemId);
  return OK;
}

/**
 * Moves the item at `slot` from one unit to another, through the inventory so the target uses the
 * same equip and combine rules. The item goes back to its slot if the target refuses it.
 */
export function moveItemBetweenUnits(state: RunState, content: Content, fromUid: number, slot: number, toUid: number): CommandResult {
  if (!canManage(state)) return fail(FailReason.WrongPhase);
  const from = ownedUnit(state, fromUid);
  const itemId = from?.items[slot];
  if (!from || !itemId || fromUid === toUid || !ownedUnit(state, toUid)) return fail(FailReason.Invalid);
  from.items.splice(slot, 1);
  state.inventory.push(itemId);
  const result = equipItem(state, content, state.inventory.length - 1, toUid);
  if (!result.ok) {
    state.inventory.pop();
    from.items.splice(slot, 0, itemId);
  }
  return result;
}

/** Previews combining two components that sit in the inventory. */
export function previewCombine(state: RunState, content: Content, a: number, b: number): ForgePreview {
  const first = state.inventory[a];
  const second = state.inventory[b];
  if (a === b || !first || !second) return { ok: false, reason: FailReason.Invalid };
  const recipe = isComponent(content.items.get(first)) && isComponent(content.items.get(second)) ? findRecipe(content, first, second) : undefined;
  if (!recipe) return { ok: false, reason: FailReason.NoRecipe };
  return { ok: true, kind: ForgeKind.Combine, result: recipe.id, inputs: [first, second], slot: Math.min(a, b) };
}

/** Combines two inventory components into a completed item, kept in the inventory at the earlier slot. */
export function combineInventory(state: RunState, content: Content, a: number, b: number): CommandResult {
  const preview = previewCombine(state, content, a, b);
  if (!preview.ok) return fail(preview.reason);
  state.inventory[preview.slot] = preview.result;
  state.inventory.splice(Math.max(a, b), 1);
  return OK;
}

export function grantComponents(state: RunState, content: Content, count: number, rng: Rng): string[] {
  const granted = Array.from({ length: count }, () => rng.pick(components(content)).id);
  state.inventory.push(...granted);
  return granted;
}

export function grantCompleted(state: RunState, content: Content, count: number, rng: Rng): string[] {
  const granted = Array.from({ length: count }, () => rng.pick(completedItems(content)).id);
  state.inventory.push(...granted);
  return granted;
}

/** Removes the player's most valuable equipped item (completed beats component). Returns its id. */
export function takeBestItem(state: RunState, content: Content): string | null {
  const score = (id: string): number => (isComponent(content.items.get(id)) ? 1 : 2);
  let best: { holder: string[]; index: number; value: number } | null = null;
  for (const holder of [...ownedUnits(state).map((unit) => unit.items), state.inventory]) {
    holder.forEach((id, index) => {
      if (!best || score(id) > best.value) best = { holder, index, value: score(id) };
    });
  }
  if (!best) return null;
  const found: { holder: string[]; index: number } = best;
  return found.holder.splice(found.index, 1)[0] ?? null;
}
