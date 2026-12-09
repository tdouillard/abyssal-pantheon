// Drag payloads and drop targets on the game screen, and the commands the views call.
import { Zone, type SlotRef } from '../../core/roster';
import { Attr } from '../classes';

export const PayloadKind = { Unit: 'unit', Item: 'item', UnitItem: 'unitItem' } as const;
export const TargetKind = { Slot: 'slot', Sell: 'sell', Item: 'item' } as const;
export const DropZone = { Bench: 'bench', Board: 'board', Sell: 'sell', Item: 'item' } as const;

/** An item held by a unit, dragged from the profile window. */
export type UnitItemPayload = { kind: typeof PayloadKind.UnitItem; uid: number; slot: number };
export type Payload = { kind: typeof PayloadKind.Unit; ref: SlotRef; uid: number } | { kind: typeof PayloadKind.Item; index: number } | UnitItemPayload;
export type Target = { kind: typeof TargetKind.Slot; ref: SlotRef } | { kind: typeof TargetKind.Sell } | { kind: typeof TargetKind.Item; index: number };

/** Reads a drop target from the data attributes the views put on slots and cells. */
export function decodeTarget(el: HTMLElement): Target | null {
  const zone = el.getAttribute(Attr.Drop);
  const index = Number(el.getAttribute(Attr.Index));
  if (zone === DropZone.Sell) return { kind: TargetKind.Sell };
  if (zone === DropZone.Item) return { kind: TargetKind.Item, index };
  if (zone === DropZone.Bench) return { kind: TargetKind.Slot, ref: { zone: Zone.Bench, index } };
  if (zone === DropZone.Board) {
    return { kind: TargetKind.Slot, ref: { zone: Zone.Board, col: Number(el.getAttribute(Attr.Col)), row: Number(el.getAttribute(Attr.Row)) } };
  }
  return null;
}

/** Commands the dock, HUD and keyboard trigger. Implemented by the game screen. */
export interface GameCommands {
  buy(slot: number): void;
  reroll(): void;
  buyXp(): void;
  lock(): void;
  fight(): void;
  cycleSpeed(): void;
  tidePower(): void;
  menu(): void;
  /** Opens the unit profile window. */
  inspect(uid: number): void;
  /** Highlights inventory items that would complete a component the unit holds (null clears). */
  hoverUnit(uid: number | null): void;
  sellUnit(uid: number): void;
  /** Looks out at the board on deck (between fights only). */
  showDeck(): void;
  /** Returns to the captain's cabin (between fights only). */
  showCabin(): void;
  /** Opens the captain's log. */
  openLog(): void;
}
