// The Run facade: the single entry point the UI, the bot and tests use to play a run.
import { BOARD, ECONOMY, TIDE_POWER } from '../../config/balance';
import { EventBus } from '../../utils/eventBus';
import { hashSeed, Rng } from '../../utils/rng';
import type { Content } from '../content';
import { RunFlag } from '../content/story';
import { WaveKind } from '../content/wave';
import { CombatSim } from '../combat/sim';
import { Team, type CombatResult } from '../combat/types';
import { buyXp } from '../economy';
import { combineInventory, equipItem, moveItemBetweenUnits, unequipItem } from '../items';
import { addToPlan, clearPlan, loadBoardIntoPlan, movePlanSlot, removeFromPlan } from '../plan';
import { moveUnit, type SlotRef } from '../roster';
import { buyUnit, createPool, reroll, sellUnit, toggleLock } from '../shop';
import { chooseHeading } from './headings';
import { buildSetup } from './loadout';
import { gainAugment, gainUnit } from './offers';
import { advanceRound, beginRound, resolveRound, withRng, type RoundReport } from './rounds';
import { generateRoute, waveFor } from './route';
import { fail, FailReason, OK, ownedUnits, PendingKind, Phase, type CommandResult, type RunState } from './state';
import { resolveStoryBeat, scheduleStories } from './stories';

export interface RunEvents {
  changed: RunState;
  failed: FailReason;
  roundEnded: RoundReport;
}

function createState(content: Content, seed: number, unlocked: readonly string[]): RunState {
  const rng = new Rng(seed);
  const { route, waves } = generateRoute(content, rng.fork('route'));
  return {
    seed,
    rngState: {
      shop: hashSeed(`${seed}:shop`),
      loot: hashSeed(`${seed}:loot`),
      combat: hashSeed(`${seed}:combat`),
      events: hashSeed(`${seed}:events`),
    },
    roundIndex: 0,
    phase: Phase.Plan,
    outcome: null,
    gold: ECONOMY.startGold,
    xp: 0,
    level: ECONOMY.startLevel,
    hull: ECONOMY.startHull,
    maxHull: ECONOMY.startHull,
    streak: 0,
    bench: Array.from({ length: BOARD.benchSize }, () => null),
    board: [],
    plan: [],
    shop: { slots: [], locked: false, freeRerolls: 0 },
    pool: createPool(content, unlocked),
    inventory: [],
    augments: [],
    interestCapBonus: 0,
    tidePowerUses: TIDE_POWER.usesPerRun,
    flags: {},
    route,
    waves,
    heading: null,
    stories: scheduleStories(content, route, waves, rng.fork('stories')),
    chapter: 0,
    overrides: [],
    pending: [],
    nextUid: 1,
    unlocked: [...unlocked],
    earnedUnlocks: [],
    stats: { roundsWon: 0, roundsLost: 0, bossesKilled: 0, goldEarned: 0, storiesSeen: [], chaptersSeen: [] },
    journal: [],
    lastReport: null,
  };
}

export class Run {
  readonly bus = new EventBus<RunEvents>();
  private lastWon = false;

  constructor(
    readonly content: Content,
    readonly state: RunState,
  ) {}

  static create(content: Content, seed: number, unlocked: readonly string[] = []): Run {
    const run = new Run(content, createState(content, seed, unlocked));
    beginRound(run.state, content);
    return run;
  }

  private done(result: CommandResult): CommandResult {
    if (result.ok) this.bus.emit('changed', this.state);
    else this.bus.emit('failed', result.reason);
    return result;
  }

  buy(slot: number): CommandResult {
    return this.done(buyUnit(this.state, this.content, slot));
  }

  sell(uid: number): CommandResult {
    return this.done(sellUnit(this.state, this.content, uid));
  }

  reroll(): CommandResult {
    return this.done(withRng(this.state, 'shop', (rng) => reroll(this.state, this.content, rng)));
  }

  buyXp(): CommandResult {
    return this.done(buyXp(this.state));
  }

  toggleLock(): CommandResult {
    return this.done(toggleLock(this.state));
  }

  move(from: SlotRef, to: SlotRef): CommandResult {
    return this.done(moveUnit(this.state, this.content, from, to));
  }

  equip(inventoryIndex: number, uid: number): CommandResult {
    return this.done(equipItem(this.state, this.content, inventoryIndex, uid));
  }

  /** Takes the item at `slot` off a unit back into the inventory. */
  unequip(uid: number, slot: number): CommandResult {
    return this.done(unequipItem(this.state, uid, slot));
  }

  /** Moves the item at `slot` from one unit to another, combining like an equip. */
  moveItem(fromUid: number, slot: number, toUid: number): CommandResult {
    return this.done(moveItemBetweenUnits(this.state, this.content, fromUid, slot, toUid));
  }

  /** Plan commands skip the failed-action toast: the planner shows its own messages. */
  private planned(result: CommandResult): CommandResult {
    if (result.ok) this.bus.emit('changed', this.state);
    return result;
  }

  planAdd(defId: string): CommandResult {
    return this.planned(addToPlan(this.state, this.content, defId));
  }

  planRemove(defId: string): CommandResult {
    return this.planned(removeFromPlan(this.state, defId));
  }

  planMove(defId: string, col: number, row: number): CommandResult {
    return this.planned(movePlanSlot(this.state, defId, col, row));
  }

  planClear(): CommandResult {
    return this.planned(clearPlan(this.state));
  }

  /** Copies the live board into the plan. */
  planLoadBoard(): CommandResult {
    return this.planned(loadBoardIntoPlan(this.state, this.content));
  }

  /** Combines two inventory components into a completed item. */
  combine(a: number, b: number): CommandResult {
    return this.done(combineInventory(this.state, this.content, a, b));
  }

  /**
   * Answers the pending decision at the head of the queue. `answer` is an option index for
   * augments and drifts, a choice id (or null) for story beats, and a unit uid for carriers.
   */
  choose(answer: number | string | null): CommandResult {
    const pending = this.state.pending[0];
    if (this.state.phase !== Phase.Choice || !pending) return this.done(fail(FailReason.WrongPhase));
    const ok = withRng(this.state, 'events', (rng) => this.resolvePending(pending, answer, rng));
    if (!ok) return this.done(fail(FailReason.Invalid));
    this.state.pending = this.state.pending.filter((entry) => entry !== pending);
    if (this.state.hull <= 0) advanceRound(this.state, this.content, false);
    else if (this.state.pending.length === 0) this.state.phase = Phase.Plan;
    return this.done(OK);
  }

  private resolvePending(pending: RunState['pending'][number], answer: number | string | null, rng: Rng): boolean {
    const state = this.state;
    switch (pending.kind) {
      case PendingKind.Augment: {
        const id = typeof answer === 'number' ? pending.options[answer] : undefined;
        if (!id && pending.options.length > 0) return false;
        if (id) gainAugment(state, this.content, id, rng);
        return true;
      }
      case PendingKind.Drift: {
        const option = typeof answer === 'number' ? pending.options[answer] : undefined;
        if (!option) return false;
        gainUnit(state, this.content, option.unitId, 1, [option.itemId]);
        return true;
      }
      case PendingKind.Story:
        return resolveStoryBeat(state, this.content, pending, typeof answer === 'string' ? answer : null, rng);
      case PendingKind.Carrier: {
        const progress = state.stories.find((entry) => entry.storyId === pending.storyId);
        const owned = ownedUnits(state);
        const unit = owned.find((entry) => entry.uid === answer) ?? owned[0];
        if (progress) progress.carrierUid = unit?.uid ?? null;
        return true;
      }
    }
  }

  /** Sails the open route choice (0 is the planned course). Does not change the phase. */
  chooseHeading(index: number): CommandResult {
    return this.done(chooseHeading(this.state, this.content, index) ? OK : fail(FailReason.Invalid));
  }

  /** True when a story lets the player sail past this round's wave without a fight. */
  canSkipFight(): boolean {
    const isBoss = waveFor(this.state, this.content).kind === WaveKind.Boss;
    return Boolean(this.state.flags[RunFlag.SkipWave]) && !isBoss;
  }

  /** Ends the plan phase and returns the combat to step, or null when the wave is skipped. */
  startCombat(): CombatSim | null {
    if (this.state.phase === Phase.Plan && this.state.heading) chooseHeading(this.state, this.content, 0);
    if (this.state.phase !== Phase.Plan) return null;
    if (this.canSkipFight()) {
      delete this.state.flags[RunFlag.SkipWave];
      this.finishCombat({
        winner: Team.Player,
        ticks: 0,
        survivors: { [Team.Player]: this.state.board.length, [Team.Enemy]: 0 },
        deadPlayerUids: [],
        bonusGold: 0,
        damageByUid: {},
      });
      return null;
    }
    this.state.phase = Phase.Combat;
    const seed = withRng(this.state, 'combat', (rng) => rng.int(Number.MAX_SAFE_INTEGER));
    this.bus.emit('changed', this.state);
    return new CombatSim(buildSetup(this.state, this.content, seed), this.content);
  }

  /** Spends the run's Tide Power on the given fight. */
  useTidePower(sim: CombatSim): boolean {
    if (this.state.tidePowerUses <= 0 || !sim.useTidePower()) return false;
    this.state.tidePowerUses -= 1;
    this.bus.emit('changed', this.state);
    return true;
  }

  finishCombat(result: CombatResult): RoundReport {
    const report = resolveRound(this.state, this.content, result);
    this.lastWon = report.won;
    this.bus.emit('roundEnded', report);
    this.bus.emit('changed', this.state);
    return report;
  }

  /** Leaves the result screen for the next round (or the end of the run). */
  next(): void {
    if (this.state.phase !== Phase.Result) return;
    advanceRound(this.state, this.content, this.lastWon);
    this.bus.emit('changed', this.state);
  }
}
