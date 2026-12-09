// Game screen controller: round flow (choices, plan timer, combat, result), commands and saving.
import { Sfx } from '../../audio/sounds';
import { PACING } from '../../config/settings';
import { WaveKind } from '../../core/content/wave';
import type { CombatSim } from '../../core/combat/sim';
import { EventKind } from '../../core/combat/types';
import { discover } from '../../core/meta';
import { enemySpecs } from '../../core/run/loadout';
import { waveFor, worldFor } from '../../core/run/route';
import type { RoundReport } from '../../core/run/rounds';
import type { Run } from '../../core/run/run';
import { ownedUnits, PendingKind, Phase, RunOutcome, type CommandResult } from '../../core/run/state';
import { t } from '../../i18n';
import { RunFlag } from '../../core/content/story';
import { Cls } from '../classes';
import { toast } from '../components/basic';
import { DragManager } from '../components/drag';
import { closeModal, modalOpen } from '../components/overlay';
import { applyZoneTokens, type AppContext, type Screen } from '../context';
import { h } from '../dom';
import { Action, SHOP_ACTIONS } from '../input';
import { BoardCells } from './boardCells';
import { openGameMenu } from './runSettings';
import { openChoice } from './choices';
import { Dock } from './dock';
import { Forge } from './forge';
import { Hud } from './hud';
import { ItemRail } from './itemRail';
import { bossAchievement, finishRun, reactToCombat, resultText } from './outcome';
import { UnitProfile } from './profile';
import { announceRound } from './roundBanner';
import { decodeTarget, PayloadKind, TargetKind, type GameCommands, type Payload, type Target } from './types';

const RESULT_DELAY = 0.9;
const RESULT_SHOW = 2.6;
const MS_PER_SECOND = 1000;

export class GameScreen implements Screen, GameCommands {
  private readonly root = h('div', { cls: Cls.Game });
  private readonly drag: DragManager<Payload, Target>;
  private readonly hud: Hud;
  private readonly dock: Dock;
  private readonly cells: BoardCells;
  private readonly rail: ItemRail;
  private readonly forge: Forge;
  private readonly profile: UnitProfile;
  private dragged: Payload | null = null;
  private timer: number | null = null;
  private speedIndex = 0;
  private combat: CombatSim | null = null;
  private resultIn = -1;
  private nextIn = -1;
  private disposed = false;
  private draggingUid: number | null = null;
  private readonly onResize = (): void => this.sync();
  private readonly offTick: () => void;

  constructor(
    private readonly ctx: AppContext,
    private readonly run: Run,
  ) {
    this.drag = new DragManager<Payload, Target>({
      decodeTarget,
      onDrop: (payload, target) => this.drop(payload, target),
      onStart: (payload) => this.dragStart(payload),
      onEnd: () => this.dragEnd(),
      onOver: (target, el) => this.forge.over(this.dragged, target, el),
    });
    this.hud = new Hud(ctx, run, this);
    this.dock = new Dock(ctx, run, this.drag, this);
    this.cells = new BoardCells(ctx, run, this.drag, this);
    this.rail = new ItemRail(ctx, run, this.drag);
    this.forge = new Forge(ctx, run, this.rail);
    this.profile = new UnitProfile(ctx, run, (uid) => this.sellUnit(uid));
    this.root.append(this.cells.el, ...this.hud.elements, this.rail.el, this.dock.el, this.profile.scrim, this.profile.el, this.rail.preview);
    ctx.root.append(this.root);
    ctx.battle.setVisible(true);
    this.offTick = ctx.scene.onTick((dt) => this.frame(dt));
    ctx.input.bind((action) => this.onAction(action));
    window.addEventListener('resize', this.onResize);
    run.bus.on('failed', (reason) => {
      toast(t(`fail.${reason}`));
      ctx.audio.play(Sfx.Error);
    });
    this.hud.setSpeed(this.speed);
    this.enterRound();
  }

  private get speed(): number {
    return PACING.speeds[this.speedIndex] ?? 1;
  }

  dispose(): void {
    this.disposed = true;
    this.ctx.audio.duckForStory(false);
    this.offTick();
    closeModal();
    this.ctx.input.bind(null);
    window.removeEventListener('resize', this.onResize);
    this.ctx.battle.endCombat();
    this.ctx.battle.showPlan([], null, null);
    this.ctx.battle.setVisible(false);
    this.root.remove();
  }

  /** Brings every view in line with the run state. */
  private sync(): void {
    const { state, content } = this.run;
    const world = worldFor(state, content);
    const wave = waveFor(state, content);
    const boss = wave.bossId ? content.bosses.get(wave.bossId) : null;
    this.ctx.scene.setWorld(world);
    this.ctx.scene.setBoss(boss);
    applyZoneTokens(world);
    this.ctx.audio.setZone(world.id, world.depth);
    this.ctx.battle.relayout();
    this.hud.render();
    this.dock.render();
    this.cells.render();
    this.rail.render();
    this.profile.render();
    if (!this.combat) {
      const reveal = wave.kind === WaveKind.Boss || Boolean(state.flags[RunFlag.RevealNextWave]);
      this.ctx.battle.showPlan(state.board, reveal ? enemySpecs(state, content) : null, this.draggingUid);
      if (state.phase === Phase.Plan) this.hud.resetBoss();
    }
    discover(this.ctx.meta, { units: ownedUnits(state).map((unit) => unit.defId), worlds: [world.id], bosses: boss ? [boss.id] : [] });
  }

  /** Starts whatever the current phase needs: a choice modal, the plan timer, or the end of the run. */
  private enterRound(): void {
    if (this.disposed) return;
    const state = this.run.state;
    this.sync();
    if (state.phase === Phase.Ended) return this.endRun();
    this.ctx.saves.saveRun(state);
    this.ctx.saveMeta();
    const pending = state.pending[0];
    if (state.phase === Phase.Choice && pending) {
      this.ctx.audio.play(Sfx.Story);
      this.ctx.audio.duckForStory(pending.kind === PendingKind.Story);
      openChoice(this.ctx, this.run, pending, (answer) => this.answer(answer));
      return;
    }
    announceRound(this.ctx, this.run, this.hud);
    const seconds = state.roundIndex === 0 ? PACING.firstRoundPlanSeconds : PACING.planSeconds;
    this.timer = this.ctx.settings.planTimer ? seconds : null;
  }

  private answer(answer: number | string | null): void {
    const result = this.run.choose(answer);
    if (!result.ok) return;
    closeModal();
    this.ctx.audio.duckForStory(false);
    this.ctx.audio.play(Sfx.Click);
    this.enterRound();
  }

  private command(result: CommandResult, sfx: Sfx): void {
    if (result.ok) this.ctx.audio.play(sfx);
    this.sync();
  }

  buy(slot: number): void {
    const before = ownedUnits(this.run.state).filter((unit) => unit.star > 1).length;
    this.command(this.run.buy(slot), Sfx.Buy);
    if (ownedUnits(this.run.state).filter((unit) => unit.star > 1).length > before) this.ctx.audio.play(Sfx.Merge);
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

  cycleSpeed(): void {
    this.speedIndex = (this.speedIndex + 1) % PACING.speeds.length;
    this.hud.setSpeed(this.speed);
  }

  tidePower(): void {
    if (this.combat && this.run.useTidePower(this.combat)) {
      this.ctx.battle.playEvents([{ kind: EventKind.TidePower }], this.speed);
      this.ctx.audio.play(Sfx.Tide);
      this.hud.render();
    }
  }

  menu(): void {
    if (modalOpen()) return;
    openGameMenu(this.ctx, () => {
      this.run.state.outcome = RunOutcome.Defeat;
      this.run.state.phase = Phase.Ended;
      this.endRun();
    });
  }

  readonly inspect = (uid: number): void => this.profile.open(uid);
  readonly hoverUnit = (uid: number | null): void => this.rail.setHint(uid);

  sellUnit(uid: number): void {
    this.command(this.run.sell(uid), Sfx.Sell);
  }

  fight(): void {
    if (this.run.state.phase !== Phase.Plan || modalOpen()) return;
    this.timer = null;
    this.hud.setTimer(null);
    this.drag.clearSelection();
    const sim = this.run.startCombat();
    if (!sim) {
      this.nextIn = RESULT_SHOW;
      this.sync();
      return;
    }
    this.combat = sim;
    this.ctx.battle.startCombat(sim);
    this.resultIn = -1;
    this.sync();
  }

  private drop(payload: Payload, target: Target): void {
    if (payload.kind === PayloadKind.Unit) {
      if (target.kind === TargetKind.Sell) return this.sellUnit(payload.uid);
      if (target.kind === TargetKind.Slot) this.command(this.run.move(payload.ref, target.ref), Sfx.Click);
      return;
    }
    this.forge.drop(payload, target);
    this.sync();
  }

  private dragStart(payload: Payload): void {
    this.dragged = payload;
    if (payload.kind !== PayloadKind.Unit) return;
    this.draggingUid = payload.uid;
    this.dock.setSelling(ownedUnits(this.run.state).find((unit) => unit.uid === payload.uid) ?? null);
    this.cells.setTargets(true);
    this.sync();
  }

  private dragEnd(): void {
    this.dragged = null;
    this.draggingUid = null;
    this.dock.setSelling(null);
    this.cells.setTargets(false);
    this.sync();
  }

  private onAction(action: Action): void {
    // Open modals own Cancel; otherwise Esc would swap a pending story or augment choice for the run menu.
    if (modalOpen()) return;
    const sellTarget = this.drag.selection;
    const map: Partial<Record<Action, () => void>> = {
      [Action.Reroll]: () => this.reroll(),
      [Action.BuyXp]: () => this.buyXp(),
      [Action.Lock]: () => this.lock(),
      [Action.Fight]: () => (this.nextIn > 0 ? (this.nextIn = 0.01) : this.fight()),
      [Action.Speed]: () => this.cycleSpeed(),
      [Action.Tide]: () => this.tidePower(),
      [Action.Cancel]: () => (this.profile.isOpen ? this.profile.close() : this.drag.selection ? this.drag.clearSelection() : this.menu()),
      [Action.Inspect]: () => this.profile.openFocused(this.drag.selection),
      [Action.Sell]: () => sellTarget?.kind === PayloadKind.Unit && this.command(this.run.sell(sellTarget.uid), Sfx.Sell),
    };
    const shopSlot = SHOP_ACTIONS.indexOf(action);
    if (shopSlot >= 0) this.buy(shopSlot);
    map[action]?.();
    if (action === Action.Sell) this.drag.clearSelection();
  }

  private frame(dt: number): void {
    if (this.disposed) return;
    this.dock.tick(dt);
    this.profile.tick(dt);
    this.ctx.input.poll();
    this.ctx.audio.update();
    if (this.timer !== null && !this.ctx.settings.planTimer) {
      this.timer = null;
      this.hud.setTimer(null);
    }
    if (this.timer !== null && this.run.state.phase === Phase.Plan && !modalOpen()) {
      this.timer -= dt;
      this.hud.setTimer(this.timer);
      if (this.timer <= 0) this.fight();
    }
    if (this.combat) this.combatFrame(dt, this.combat);
    if (this.nextIn > 0 && (this.nextIn -= dt) <= 0) this.nextRound();
  }

  private combatFrame(dt: number, sim: CombatSim): void {
    const events = this.ctx.battle.advance(dt, this.speed);
    reactToCombat(this.ctx, this.hud, events, sim);
    if (!sim.result) return;
    if (this.resultIn < 0) this.resultIn = RESULT_DELAY;
    else if ((this.resultIn -= dt) <= 0) this.showResult(this.run.finishCombat(sim.result));
  }

  private showResult(report: RoundReport): void {
    this.combat = null;
    this.resultIn = -1;
    bossAchievement(this.ctx, waveFor(this.run.state, this.run.content), report);
    const { title, sub } = resultText(this.run.content, report);
    this.hud.showBanner(title, sub, false, RESULT_SHOW * MS_PER_SECOND);
    this.ctx.audio.play(report.won ? Sfx.Victory : Sfx.Defeat);
    this.nextIn = RESULT_SHOW;
    this.sync();
  }

  private nextRound(): void {
    this.nextIn = -1;
    this.ctx.battle.endCombat();
    this.run.next();
    this.enterRound();
  }

  private endRun(): void {
    finishRun(this.ctx, this.run.state);
  }
}
