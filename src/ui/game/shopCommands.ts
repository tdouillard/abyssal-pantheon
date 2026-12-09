// Shop and sell commands for the game screen: each plays its sound on success, then refreshes the views.
import { Sfx } from '../../audio/sounds';
import { ownedUnits, type CommandResult } from '../../core/run/state';
import type { Run } from '../../core/run/run';
import type { AppContext } from '../context';

const MERGE_STAR = 2;

export class ShopCommands {
  constructor(
    private readonly ctx: AppContext,
    private readonly run: Run,
    private readonly sync: () => void,
  ) {}

  /** Plays the sound when the command succeeded, then refreshes every view. */
  command(result: CommandResult, sfx: Sfx): void {
    if (result.ok) this.ctx.audio.play(sfx);
    this.sync();
  }

  buy(slot: number): void {
    const before = this.starredCount();
    this.command(this.run.buy(slot), Sfx.Buy);
    if (this.starredCount() > before) this.ctx.audio.play(Sfx.Merge);
  }

  reroll(): void {
    this.command(this.run.reroll(), Sfx.Reroll);
  }

  buyXp(): void {
    const level = this.run.state.level;
    this.command(this.run.buyXp(), Sfx.Click);
    if (this.run.state.level > level) this.ctx.audio.play(Sfx.LevelUp);
  }

  lock(): void {
    this.command(this.run.toggleLock(), Sfx.Click);
  }

  sell(uid: number): void {
    this.command(this.run.sell(uid), Sfx.Sell);
  }

  /** Owned units at two stars or above; a rise after a buy means a merge happened. */
  private starredCount(): number {
    return ownedUnits(this.run.state).filter((unit) => unit.star >= MERGE_STAR).length;
  }
}
