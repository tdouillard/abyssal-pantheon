// Game screen controller: round flow (choices, plan timer, combat, result), commands and saving.
import { Sfx } from '../../audio/sounds';
import { PACING } from '../../config/settings';
import { WaveKind } from '../../core/content/wave';
import type { CombatSim } from '../../core/combat/sim';
import { EventKind, type CombatEvent } from '../../core/combat/types';
import { discover } from '../../core/meta';
import { unitAt } from '../../core/roster';
import { enemySpecs } from '../../core/run/loadout';
import { roundInfo, waveFor, worldFor } from '../../core/run/route';
import type { RoundReport } from '../../core/run/rounds';
import type { Run } from '../../core/run/run';
import { ownedUnits, Phase, RunOutcome, type CommandResult } from '../../core/run/state';
import { t, text } from '../../i18n';
import { RunFlag } from '../../core/content/story';
import { Cls } from '../classes';
import { button, toast } from '../components/basic';
import { DragManager } from '../components/drag';
import { closeModal, modalOpen, openModal } from '../components/overlay';
import { applyZoneTokens, type AppContext, type Screen } from '../context';
import { h } from '../dom';
import { Action, SHOP_ACTIONS } from '../input';
import { BoardCells } from './boardCells';
import { openChoice } from './choices';
import { Dock } from './dock';
import { Hud } from './hud';
import { bossAchievement, finishRun, resultText } from './outcome';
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
    });
    this.hud = new Hud(ctx, run, this.drag, this);
    this.dock = new Dock(ctx, run, this.drag, this);
    this.cells = new BoardCells(ctx, run, this.drag);
    this.root.append(this.cells.el, ...this.hud.elements, this.dock.el);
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
    this.ctx.audio.setDepth(world.depth);
    this.ctx.battle.relayout();
    this.hud.render();
    this.dock.render();
    this.cells.render();
    if (!this.combat) {
      const reveal = wave.kind === WaveKind.Boss || Boolean(state.flags[RunFlag.RevealNextWave]);
      this.ctx.battle.showPlan(state.board, reveal ? enemySpecs(state, content) : null, this.draggingUid);
      this.hud.setBossPhase(boss, -1);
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
      openChoice(this.ctx, this.run, pending, (answer) => this.answer(answer));
      return;
    }
    const wave = waveFor(state, this.run.content);
    if (wave.kind === WaveKind.Boss && wave.bossId) {
      this.hud.showBanner(text.boss(wave.bossId), t('hud.wave.boss'), true);
      this.ctx.audio.play(Sfx.BossSwell);
    } else {
      const label = roundInfo(this.run.content, state.roundIndex)?.label ?? '';
      this.hud.showBanner(t('hud.round', { label }), text.worldName(worldFor(state, this.run.content).id));
    }
    const seconds = state.roundIndex === 0 ? PACING.firstRoundPlanSeconds : PACING.planSeconds;
    this.timer = this.ctx.settings.planTimer ? seconds : null;
  }

  private answer(answer: number | string | null): void {
    const result = this.run.choose(answer);
    if (!result.ok) return;
    closeModal();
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
    const resume = button(t('menu.resume'), () => modal.close(), { primary: true });
    const abandon = button(t('menu.abandon'), () => {
      modal.close();
      this.run.state.outcome = RunOutcome.Defeat;
      this.run.state.phase = Phase.Ended;
      this.endRun();
    });
    const modal = openModal({ title: t('hud.menu'), body: t('menu.abandonConfirm'), actions: [resume, abandon], onCancel: () => modal.close() });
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
    const state = this.run.state;
    if (payload.kind === PayloadKind.Unit) {
      if (target.kind === TargetKind.Sell) return this.command(this.run.sell(payload.uid), Sfx.Sell);
      return this.command(this.run.move(payload.ref, target.ref), Sfx.Click);
    }
    if (target.kind !== TargetKind.Slot) return;
    const unit = unitAt(state, target.ref);
    if (unit) this.command(this.run.equip(payload.index, unit.uid), Sfx.Buy);
  }

  private dragStart(payload: Payload): void {
    if (payload.kind !== PayloadKind.Unit) return;
    this.draggingUid = payload.uid;
    this.dock.setSelling(ownedUnits(this.run.state).find((unit) => unit.uid === payload.uid) ?? null);
    this.cells.setTargets(true);
    this.sync();
  }

  private dragEnd(): void {
    this.draggingUid = null;
    this.dock.setSelling(null);
    this.cells.setTargets(false);
    this.sync();
  }

  private onAction(action: Action): void {
    if (modalOpen() && action !== Action.Cancel) return;
    const sellTarget = this.drag.selection;
    const map: Partial<Record<Action, () => void>> = {
      [Action.Reroll]: () => this.reroll(),
      [Action.BuyXp]: () => this.buyXp(),
      [Action.Lock]: () => this.lock(),
      [Action.Fight]: () => (this.nextIn > 0 ? (this.nextIn = 0.01) : this.fight()),
      [Action.Speed]: () => this.cycleSpeed(),
      [Action.Tide]: () => this.tidePower(),
      [Action.Cancel]: () => (this.drag.selection ? this.drag.clearSelection() : this.menu()),
      [Action.Sell]: () => sellTarget?.kind === PayloadKind.Unit && this.command(this.run.sell(sellTarget.uid), Sfx.Sell),
    };
    const shopSlot = SHOP_ACTIONS.indexOf(action);
    if (shopSlot >= 0) this.buy(shopSlot);
    map[action]?.();
    if (action === Action.Sell) this.drag.clearSelection();
  }

  private frame(dt: number): void {
    if (this.disposed) return;
    this.ctx.input.poll();
    this.ctx.audio.update();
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
    this.react(events, sim);
    if (!sim.result) return;
    if (this.resultIn < 0) this.resultIn = RESULT_DELAY;
    else if ((this.resultIn -= dt) <= 0) this.showResult(this.run.finishCombat(sim.result));
  }

  private react(events: readonly CombatEvent[], sim: CombatSim): void {
    for (const event of events) {
      if (event.kind === EventKind.Damage) this.ctx.audio.play(event.crit ? Sfx.Crit : Sfx.Hit);
      else if (event.kind === EventKind.Cast) this.ctx.audio.play(Sfx.Cast);
      else if (event.kind === EventKind.Death) this.ctx.audio.play(Sfx.Death);
      else if (event.kind === EventKind.Hazard) this.ctx.audio.play(Sfx.Hazard);
      else if (event.kind === EventKind.Phase && sim.sim.boss) {
        const boss = sim.sim.boss.def;
        this.ctx.audio.play(Sfx.Phase);
        this.hud.setBossPhase(boss, event.index);
        if (event.index > 0) this.hud.showBanner(text.bossPhase(boss.id, event.index), t('tip.phase', { n: event.index + 1, name: text.boss(boss.id) }), true);
      }
    }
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
