// Game screen controller: round flow (choices, plan timer, combat, result), commands and saving.
import { Sfx } from '../../audio/sounds';
import { PACING } from '../../config/settings';
import { WaveKind } from '../../core/content/wave';
import type { CombatSim } from '../../core/combat/sim';
import { discover } from '../../core/meta';
import { enemySpecs, unitSheet } from '../../core/run/loadout';
import { waveFor, worldFor } from '../../core/run/route';
import type { RoundReport } from '../../core/run/rounds';
import type { Run } from '../../core/run/run';
import { ownedUnits, PendingKind, Phase, RunOutcome } from '../../core/run/state';
import { t } from '../../i18n';
import { RunFlag } from '../../core/content/story';
import { Cls } from '../classes';
import { toast } from '../components/basic';
import { DragManager } from '../components/drag';
import { closeModal, modalOpen } from '../components/overlay';
import { applyZoneTokens, type AppContext, type Screen } from '../context';
import { h } from '../dom';
import type { Action } from '../input';
import { routeAction } from './actionRouter';
import { BoardCells } from './boardCells';
import { openGameMenu } from './runSettings';
import { openChoice } from './choices';
import { Dock } from './dock';
import { Forge } from './forge';
import { Hud } from './hud';
import { ItemRail } from './itemRail';
import { bossAchievement, finishRun, reactToCombat, resultText } from './outcome';
import { PlannerTab, TeamPlanner } from './planner';
import { UnitProfile } from './profile';
import { GameDrops } from './gameDrops';
import { CombatControls } from './combatControls';
import { ShopCommands } from './shopCommands';
import { decodeTarget, type GameCommands, type Payload, type Target } from './types';
import { VoyageView } from './voyageView';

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
  private readonly planner: TeamPlanner;
  private readonly drops: GameDrops;
  private readonly shop: ShopCommands;
  private readonly controls: CombatControls;
  private readonly voyage: VoyageView;
  private timer: number | null = null;
  private combat: CombatSim | null = null;
  private resultIn = -1;
  private nextIn = -1;
  private disposed = false;
  private readonly onResize = (): void => this.sync();
  private readonly offTick: () => void;

  constructor(
    private readonly ctx: AppContext,
    private readonly run: Run,
  ) {
    this.drag = new DragManager<Payload, Target>({
      decodeTarget,
      onDrop: (payload, target) => this.drops.drop(payload, target),
      onStart: (payload) => this.drops.start(payload),
      onEnd: () => this.drops.end(),
      onOver: (target, el) => this.forge.over(this.drops.dragged, target, el),
    });
    this.hud = new Hud(ctx, run, this);
    this.controls = new CombatControls(ctx, run, this.hud, () => this.combat);
    this.dock = new Dock(ctx, run, this.drag, this);
    this.cells = new BoardCells(ctx, run, this.drag, this);
    this.rail = new ItemRail(ctx, run, this.drag);
    this.forge = new Forge(ctx, run, this.rail);
    this.shop = new ShopCommands(ctx, run, () => this.sync());
    this.drops = new GameDrops(run, this.dock, this.cells, this.forge, this.shop, () => this.sync());
    this.profile = new UnitProfile(ctx, run, this.drag, (uid) => this.sellUnit(uid));
    this.planner = new TeamPlanner(ctx, run);
    this.voyage = new VoyageView({ ctx, run, hud: this.hud, root: this.root, sync: () => this.sync(), openCodex: () => this.planner.show(PlannerTab.Codex) });
    this.root.append(...this.voyage.elements, this.cells.el, ...this.hud.elements, this.planner.bar, this.rail.el, this.dock.el, this.profile.scrim, this.profile.el, this.rail.preview, this.planner.el);
    ctx.root.append(this.root);
    ctx.battle.setVisible(true);
    this.offTick = ctx.scene.onTick((dt) => this.frame(dt));
    ctx.input.bind((action) => this.onAction(action));
    window.addEventListener('resize', this.onResize);
    run.bus.on('failed', (reason) => {
      toast(t(`fail.${reason}`));
      ctx.audio.play(Sfx.Error);
    });
    this.hud.setSpeed(this.controls.speed);
    this.enterRound();
  }

  dispose(): void {
    this.disposed = true;
    this.ctx.audio.duckForStory(false);
    this.offTick();
    closeModal();
    this.planner.dispose();
    this.voyage.dispose();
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
    // On deck the next world stays unheard and unseen until landfall.
    if (!this.voyage.onDeck) {
      applyZoneTokens(world);
      this.ctx.audio.setZone(world.id, world.depth);
    }
    this.ctx.battle.relayout();
    this.hud.render();
    this.dock.render();
    this.cells.render();
    this.rail.render();
    this.profile.render();
    this.planner.refresh();
    if (!this.combat) {
      const reveal = wave.kind === WaveKind.Boss || Boolean(state.flags[RunFlag.RevealNextWave]);
      this.ctx.battle.showPlan(state.board, reveal && !this.voyage.onDeck ? enemySpecs(state, content) : null, this.drops.draggingUid, (unit) => unitSheet(state, content, unit).final);
      if (state.phase === Phase.Plan) this.hud.resetBoss();
    }
    discover(this.ctx.meta, { units: ownedUnits(state).map((unit) => unit.defId), worlds: [world.id], bosses: boss ? [boss.id] : [] });
  }

  /** Starts whatever the current phase needs: a choice modal, the plan timer, or the end of the run. */
  private enterRound(): void {
    if (this.disposed) return;
    const state = this.run.state;
    // End first: a dead run must not depend on redrawing a round that will never be played.
    if (state.phase === Phase.Ended) return this.endRun();
    if (state.phase === Phase.Plan || state.phase === Phase.Choice) this.voyage.arrive();
    this.sync();
    this.ctx.saves.saveRun(state);
    this.ctx.saveMeta();
    const pending = state.pending[0];
    if (state.phase === Phase.Choice && pending) {
      this.ctx.audio.play(Sfx.Story);
      this.ctx.audio.duckForStory(pending.kind === PendingKind.Story);
      openChoice(this.ctx, this.run, pending, (answer) => this.answer(answer));
      return;
    }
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

  readonly buy = (slot: number): void => this.shop.buy(slot);
  readonly reroll = (): void => this.shop.reroll();
  readonly buyXp = (): void => this.shop.buyXp();
  readonly lock = (): void => this.shop.lock();
  readonly sellUnit = (uid: number): void => this.shop.sell(uid);
  readonly showDeck = (): void => this.voyage.showDeck();
  readonly showCabin = (): void => this.voyage.showCabin();
  readonly openLog = (): void => this.voyage.openLog();

  readonly cycleSpeed = (): void => this.controls.cycleSpeed();
  readonly tidePower = (): void => this.controls.tidePower();

  menu(): void {
    if (modalOpen()) return;
    openGameMenu(this.ctx, () => {
      this.run.state.outcome = RunOutcome.Defeat;
      this.run.state.phase = Phase.Ended;
      this.endRun();
    });
  }

  readonly inspect = (uid: number): void => {
    this.profile.open(uid);
    this.ctx.battle.showRange(uid);
  };
  readonly hoverUnit = (uid: number | null): void => this.rail.setHint(uid);

  /** Lands the crew on the fight site (from the cabin or deck), then starts the fight. */
  fight(): void {
    if (this.voyage.landing || this.run.state.phase !== Phase.Plan || modalOpen()) return;
    this.timer = null;
    this.hud.setTimer(null);
    this.drag.clearSelection();
    this.voyage.land(() => this.launch());
  }

  /** Starts the combat once the crew has reached the fight site. */
  private launch(): void {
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

  private onAction(action: Action): void {
    // Open modals own Cancel; otherwise Esc would swap a pending story or augment choice for the run menu.
    if (modalOpen()) return;
    routeAction(action, { game: this, drag: this.drag, profile: this.profile, pressFight: () => this.pressFight() });
  }

  /** A press during the short pause after a result skips the pause; otherwise it starts the fight. */
  private pressFight(): void {
    if (this.nextIn > 0) this.nextIn = 0.01;
    else this.fight();
  }

  private frame(dt: number): void {
    if (this.disposed) return;
    this.voyage.tick(dt);
    this.dock.tick(dt);
    this.profile.tick(dt);
    if (!this.profile.isOpen) this.ctx.battle.showRange(null);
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
    const events = this.ctx.battle.advance(dt, this.controls.speed);
    reactToCombat(this.ctx, this.hud, events, sim);
    if (!sim.result) return;
    if (this.resultIn < 0) this.resultIn = RESULT_DELAY;
    else if ((this.resultIn -= dt) <= 0) this.showResult(this.run.finishCombat(sim.result));
  }

  private showResult(report: RoundReport): void {
    this.combat = null;
    this.resultIn = -1;
    bossAchievement(this.ctx, waveFor(this.run.state, this.run.content), report);
    this.voyage.recordReport(report);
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
