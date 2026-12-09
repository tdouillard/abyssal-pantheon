// Fading death animations: a fallen unit stays on screen until its fade ends, then it is destroyed.
import type { UnitView } from './unitView';

interface Dying {
  view: UnitView;
  left: number;
  total: number;
}

export class DyingUnits {
  private entries: Dying[] = [];

  /** Starts the fade of a unit that will stay visible for `total` seconds. */
  add(view: UnitView, total: number): void {
    this.entries.push({ view, left: total, total });
  }

  /** Advances every fade by `dt` seconds and destroys the views whose fade has ended. */
  update(dt: number, speed: number): void {
    this.entries = this.entries.filter((entry) => {
      entry.left -= dt;
      entry.view.setDeathProgress(1 - Math.max(0, entry.left) / entry.total);
      entry.view.update(dt, speed);
      if (entry.left > 0) return true;
      entry.view.destroy();
      return false;
    });
  }

  /** Destroys every fading view at once (used when combat ends). */
  clear(): void {
    this.entries.forEach(({ view }) => view.destroy());
    this.entries = [];
  }
}
