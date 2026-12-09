// Routes keyboard and gamepad actions to game commands. Modal guarding stays with the caller.
import { Action, SHOP_ACTIONS } from '../input';
import type { DragManager } from '../components/drag';
import type { UnitProfile } from './profile';
import { PayloadKind, type GameCommands, type Payload, type Target } from './types';

/** Everything an action can touch on the game screen. */
export interface ActionHost {
  readonly game: GameCommands;
  readonly drag: DragManager<Payload, Target>;
  readonly profile: UnitProfile;
  /** Fight, or skip the short pause after a result. */
  pressFight(): void;
}

/** Runs the command bound to an action. Shop slots map to buy(slot). */
export function routeAction(action: Action, host: ActionHost): void {
  const { game, drag, profile } = host;
  const shopSlot = SHOP_ACTIONS.indexOf(action);
  if (shopSlot >= 0) game.buy(shopSlot);
  switch (action) {
    case Action.Reroll:
      return game.reroll();
    case Action.BuyXp:
      return game.buyXp();
    case Action.Lock:
      return game.lock();
    case Action.Fight:
      return host.pressFight();
    case Action.Speed:
      return game.cycleSpeed();
    case Action.Tide:
      return game.tidePower();
    case Action.Deck:
      return game.showDeck();
    case Action.Cabin:
      return game.showCabin();
    case Action.Log:
      return game.openLog();
    case Action.Cancel:
      if (profile.isOpen) return profile.close();
      if (drag.selection) return drag.clearSelection();
      return game.menu();
    case Action.Inspect:
      return profile.openFocused(drag.selection);
    case Action.Sell: {
      const selection = drag.selection;
      if (selection?.kind === PayloadKind.Unit) game.sellUnit(selection.uid);
      return drag.clearSelection();
    }
    default:
      return;
  }
}
