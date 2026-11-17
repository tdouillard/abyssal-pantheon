// A simple rule-based player used by the balance simulator and tests. Plays through the Run facade only.
import { BOARD, BOT, COPIES_PER_STAR, ECONOMY } from '../config/balance';
import { COMBAT } from '../config/combat';
import { Zone, unitCap, type SlotRef } from './roster';
import type { Run } from './run/run';
import { ownedUnits, PendingKind, Phase, type UnitInstance } from './run/state';
import { unitPrice } from './shop';

/** Column preference: centre first so the front line forms around the middle. */
const COLUMN_ORDER: readonly number[] = BOT.columnOrder;
const FRONT_ROW = 0;
const BACK_ROW = BOARD.playerRows - 1;

function score(run: Run, unit: UnitInstance): number {
  return run.content.units.get(unit.defId).cost * (COPIES_PER_STAR[unit.star] ?? 1) + unit.items.length;
}

function refOf(run: Run, uid: number): SlotRef | null {
  const benchIndex = run.state.bench.findIndex((unit) => unit?.uid === uid);
  if (benchIndex >= 0) return { zone: Zone.Bench, index: benchIndex };
  const slot = run.state.board.find((entry) => entry.unit.uid === uid);
  return slot ? { zone: Zone.Board, col: slot.col, row: slot.row } : null;
}

/** Prefers choices that cost no gold, so the bot never starves its own economy. */
function storyChoice(run: Run, storyId: string, beat: number, choiceIds: readonly string[]): void {
  if (choiceIds.length === 0) {
    run.choose(null);
    return;
  }
  const choices = run.content.stories.get(storyId).beats[beat]?.choices ?? [];
  const costs = (id: string): number => (choices.find((entry) => entry.id === id)?.requires?.minGold ?? 0);
  const ordered = [...choiceIds].sort((a, b) => costs(a) - costs(b));
  ordered.some((id) => run.choose(id).ok);
}

function resolvePending(run: Run): void {
  for (let guard = 0; run.state.phase === Phase.Choice && guard < BOARD.benchSize; guard++) {
    const pending = run.state.pending[0];
    if (!pending) return;
    if (pending.kind === PendingKind.Story) storyChoice(run, pending.storyId, pending.beat, pending.choiceIds);
    else if (pending.kind === PendingKind.Carrier) {
      const best = [...ownedUnits(run.state)].sort((a, b) => score(run, b) - score(run, a))[0];
      run.choose(best?.uid ?? null);
    } else run.choose(0);
  }
}

function shop(run: Run): void {
  const state = run.state;
  const reserve = state.roundIndex >= BOT.reserveFromRound ? BOT.reserve : 0;
  const target = Math.min(ECONOMY.maxLevel, BOT.levelBase + Math.floor(state.roundIndex / BOT.levelStep));
  const leveling = state.roundIndex >= BOT.levelFromRound;
  while (leveling && state.level < target && state.gold >= ECONOMY.xpCost + reserve && run.buyXp().ok);
  const owned = new Set(ownedUnits(state).map((unit) => unit.defId));
  state.shop.slots.forEach((unitId, slot) => {
    if (!unitId) return;
    const wanted = owned.has(unitId) || run.content.units.get(unitId).cost >= Math.min(state.level, BOT.levelBase);
    if (wanted && state.gold - unitPrice(state, run.content, unitId) >= reserve && run.buy(slot).ok) owned.add(unitId);
  });
  if (state.gold > BOT.rerollAbove && run.reroll().ok) shop(run);
}

function equipItems(run: Run): void {
  const carriers = [...run.state.board.map((slot) => slot.unit)].sort((a, b) => score(run, b) - score(run, a));
  for (let index = run.state.inventory.length - 1; index >= 0; index--) {
    carriers.some((unit) => run.equip(index, unit.uid).ok);
  }
}

function sellExtras(run: Run): void {
  const bench = () => run.state.bench.filter((unit): unit is UnitInstance => unit !== null);
  while (bench().length >= BOT.benchSellAt) {
    const weakest = bench().sort((a, b) => score(run, a) - score(run, b))[0];
    if (!weakest || bench().length <= BOT.benchKeep || !run.sell(weakest.uid).ok) return;
  }
}

/** Puts the strongest units on the board: melee in front, ranged at the back. */
function position(run: Run): void {
  const cap = unitCap(run.state, run.content);
  const desired = [...ownedUnits(run.state)].sort((a, b) => score(run, b) - score(run, a)).slice(0, cap);
  const onBench = desired.filter((unit) => refOf(run, unit.uid)?.zone === Zone.Bench);
  const spare = run.state.board.filter((slot) => !desired.includes(slot.unit));
  onBench.forEach((unit, index) => {
    const from = refOf(run, unit.uid);
    const swap = spare[index];
    if (from && swap) run.move(from, { zone: Zone.Board, col: swap.col, row: swap.row });
  });
  const used = new Map<number, number>();
  for (const unit of desired) {
    const melee = run.content.units.get(unit.defId).stats.range <= COMBAT.meleeRange;
    const row = melee ? FRONT_ROW : BACK_ROW;
    const count = used.get(row) ?? 0;
    used.set(row, count + 1);
    const col = COLUMN_ORDER[count % COLUMN_ORDER.length] ?? 0;
    const from = refOf(run, unit.uid);
    if (from) run.move(from, { zone: Zone.Board, col, row });
  }
}

/** Plays the current plan phase: choices, shop, items and positioning. */
export function botPlan(run: Run): void {
  resolvePending(run);
  if (run.state.phase !== Phase.Plan) return;
  shop(run);
  sellExtras(run);
  position(run);
  equipItems(run);
}

/** Plays a whole run headlessly and returns the finished run. */
export function botPlayRun(run: Run): Run {
  const phase = (): Phase => run.state.phase;
  while (phase() !== Phase.Ended) {
    botPlan(run);
    if (phase() === Phase.Ended) break;
    if (phase() !== Phase.Plan) throw new Error(`Bot stuck in phase ${run.state.phase}`);
    const sim = run.startCombat();
    if (sim) run.finishCombat(sim.run());
    run.next();
  }
  return run;
}
