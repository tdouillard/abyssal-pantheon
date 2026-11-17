// Item inventory: equipping, and combining two components into a completed item.
import { BOARD } from '../config/balance';
import type { Rng } from '../utils/rng';
import type { Content } from './content';
import type { ItemDef } from './content/item';
import { fail, FailReason, OK, ownedUnits, type CommandResult, type RunState } from './run/state';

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

/** Moves an inventory item onto a unit, combining with a held component when a recipe exists. */
export function equipItem(state: RunState, content: Content, inventoryIndex: number, uid: number): CommandResult {
  const itemId = state.inventory[inventoryIndex];
  const unit = ownedUnits(state).find((owned) => owned.uid === uid);
  if (!itemId || !unit) return fail(FailReason.Invalid);
  const incoming = content.items.get(itemId);
  if (isComponent(incoming)) {
    const heldIndex = unit.items.findIndex((held) => isComponent(content.items.get(held)));
    const held = unit.items[heldIndex];
    const recipe = held ? findRecipe(content, held, itemId) : undefined;
    if (recipe) {
      unit.items[heldIndex] = recipe.id;
      state.inventory.splice(inventoryIndex, 1);
      return OK;
    }
  }
  if (unit.items.length >= BOARD.maxItemsPerUnit) return fail(FailReason.ItemsFull);
  unit.items.push(itemId);
  state.inventory.splice(inventoryIndex, 1);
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
