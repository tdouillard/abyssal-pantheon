// Shared test fixtures: one validated content bundle and quick ways to build runs and units.
import { Run } from '../src/core/run/run';
import { Phase, type UnitInstance } from '../src/core/run/state';
import { createContent } from '../src/data/content';

export const content = createContent();

/** A run sitting in its plan phase with plenty of gold and no pending choices. */
export function planRun(seed = 7, gold = 100): Run {
  const run = Run.create(content, seed);
  run.state.pending = [];
  run.state.stories = [];
  run.state.phase = Phase.Plan;
  run.state.gold = gold;
  return run;
}

export function makeUnit(run: Run, defId: string, star = 1, items: string[] = []): UnitInstance {
  return { uid: run.state.nextUid++, defId, star, items };
}

/** Puts a unit on the bench at the first free slot and returns it. */
export function benchUnit(run: Run, defId: string, star = 1, items: string[] = []): UnitInstance {
  const unit = makeUnit(run, defId, star, items);
  const index = run.state.bench.indexOf(null);
  run.state.bench[index] = unit;
  return unit;
}
