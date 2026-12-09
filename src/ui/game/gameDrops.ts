// Drag routing for the game screen: drop targets, the selling highlight and forge drops.
import { Sfx } from '../../audio/sounds';
import { ownedUnits } from '../../core/run/state';
import type { Run } from '../../core/run/run';
import type { BoardCells } from './boardCells';
import type { Dock } from './dock';
import type { Forge } from './forge';
import type { ShopCommands } from './shopCommands';
import { PayloadKind, TargetKind, type Payload, type Target } from './types';

/** Routes drops onto the bench, board, forge and sell target, and tracks the dragged unit. */
export class GameDrops {
  dragged: Payload | null = null;
  draggingUid: number | null = null;

  constructor(
    private readonly run: Run,
    private readonly dock: Dock,
    private readonly cells: BoardCells,
    private readonly forge: Forge,
    private readonly shop: ShopCommands,
    private readonly sync: () => void,
  ) {}

  start(payload: Payload): void {
    this.dragged = payload;
    if (payload.kind !== PayloadKind.Unit) return;
    this.draggingUid = payload.uid;
    this.dock.setSelling(ownedUnits(this.run.state).find((unit) => unit.uid === payload.uid) ?? null);
    this.cells.setTargets(true);
    this.sync();
  }

  end(): void {
    this.dragged = null;
    this.draggingUid = null;
    this.dock.setSelling(null);
    this.cells.setTargets(false);
    this.sync();
  }

  drop(payload: Payload, target: Target): void {
    if (payload.kind === PayloadKind.Unit) {
      if (target.kind === TargetKind.Sell) return this.shop.sell(payload.uid);
      if (target.kind === TargetKind.Slot) this.shop.command(this.run.move(payload.ref, target.ref), Sfx.Click);
      return;
    }
    if (payload.kind === PayloadKind.UnitItem) this.forge.dropHeld(payload, target);
    else this.forge.drop(payload, target);
    this.sync();
  }
}
