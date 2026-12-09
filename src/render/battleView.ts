// Draws the board's units: the plan-phase formation, or a live combat stepped in real time.
import { BOARD } from '../config/balance';
import { COMBAT } from '../config/combat';
import { FEEL } from '../config/feel';
import type { Content } from '../core/content';
import { statusGlyphs, tweenedPoint, vitalsOf, type Tween } from './battleSync';
import { DAMAGE_TINT, DEFAULT_HAZARD, dangerTint, HAZARD_TINT, HEAL, MISS, SHIELD } from './fxPalette';
import type { CombatSim } from '../core/combat/sim';
import { EventKind, Team, type CombatEvent, type CombatUnit, type UnitSpec } from '../core/combat/types';
import type { BoardSlot } from '../core/run/state';
import { BoardView } from './boardView';
import { Quality } from '../config/settings';
import { prefersReducedMotion } from '../utils/motion';
import { toNumber } from './color';
import { Feel, feelEnabled } from './feel';
import { Fx } from './fx';
import { hexToScreen, TILT, type Point } from './layout';
import type { Scene } from './scene';
import { TEAM_COLOR } from './unitArt';
import { UnitView } from './unitView';

const DEATH_FADE = 0.45;
/** Where hits and projectiles land on a unit, in native pixels above its feet (scale 1). */
const CHEST_HEIGHT = 30;
const CELEBRATE_TINT = 0xf2cc6b;
const PROJECTILE_SECONDS = 0.18;
const BIG_HIT = 300;

export class BattleView {
  readonly board = new BoardView();
  readonly fx: Fx;
  private views = new Map<string, UnitView>();
  private dying: Array<{ view: UnitView; left: number; total: number }> = [];
  private tweens = new Map<number, Tween>();
  private sim: CombatSim | null = null;
  private tickProgress = 0;
  private speed = 1;
  private readonly feel = new Feel();

  constructor(
    private readonly scene: Scene,
    private readonly content: Content,
  ) {
    this.fx = new Fx(scene);
    scene.board.addChild(this.board.container);
    scene.fx.addChild(this.fx.container);
    this.setVisible(false);
    scene.onTick((dt) => this.frame(dt));
  }

  /** The board is only shown on the game screen; menus show the bare backdrop. */
  setVisible(visible: boolean): void {
    this.board.container.visible = visible;
    this.scene.units.visible = visible;
    this.fx.container.visible = visible;
  }

  get combat(): CombatSim | null {
    return this.sim;
  }

  /** Re-lays out every view after a resize. */
  relayout(): void {
    this.paintBoard();
    for (const view of this.views.values()) view.relayout(this.scene.layout.radius);
  }

  private paintBoard(): void {
    if (this.scene.zone) this.board.paint(this.scene.layout, this.scene.zone, this.scene.width, this.scene.height);
  }

  private clearViews(): void {
    this.views.forEach((view) => view.destroy());
    this.views.clear();
    this.dying.forEach(({ view }) => view.destroy());
    this.dying = [];
    this.tweens.clear();
    this.fx.clear();
    this.board.clearTelegraphs();
  }

  private ensure(key: string, defId: string, enemy: boolean, star: number): UnitView {
    let view = this.views.get(key);
    if (!view) {
      view = new UnitView(this.scene, this.content.units.get(defId), enemy, star);
      this.views.set(key, view);
      this.scene.units.addChild(view.container);
    }
    return view;
  }

  /** Shows the player's formation and, when known, the enemy wave. `hiddenUid` is being dragged. */
  showPlan(board: readonly BoardSlot[], enemies: readonly UnitSpec[] | null, hiddenUid: number | null): void {
    this.sim = null;
    const wanted = new Set<string>();
    for (const slot of board) {
      const key = `p:${slot.unit.uid}:${slot.unit.star}`;
      wanted.add(key);
      const view = this.ensure(key, slot.unit.defId, false, slot.unit.star);
      view.moveTo(hexToScreen(this.scene.layout, { col: slot.col, row: BOARD.playerRows + slot.row }));
      view.setGhost(slot.unit.uid === hiddenUid);
    }
    (enemies ?? []).forEach((spec, index) => {
      const key = `e:${index}:${spec.defId}:${spec.pos.col},${spec.pos.row}`;
      wanted.add(key);
      this.ensure(key, spec.defId, true, spec.star).moveTo(hexToScreen(this.scene.layout, spec.pos));
    });
    for (const [key, view] of this.views) {
      if (wanted.has(key)) continue;
      view.destroy();
      this.views.delete(key);
    }
    this.board.clearTelegraphs();
    this.board.drawFeatures(this.scene.layout, new Map());
  }

  startCombat(sim: CombatSim): void {
    this.clearViews();
    this.sim = sim;
    this.tickProgress = 0;
    for (const unit of sim.units) this.spawnView(unit);
    this.board.drawFeatures(this.scene.layout, sim.sim.features);
  }

  private spawnView(unit: CombatUnit): void {
    const view = this.ensure(`c:${unit.id}`, unit.defId, unit.team === Team.Enemy, unit.star);
    view.moveTo(hexToScreen(this.scene.layout, unit.pos));
  }

  /** Advances the live combat by real time. Returns the events produced so the UI can react. */
  advance(dt: number, speed: number): CombatEvent[] {
    const sim = this.sim;
    if (!sim || sim.result) return [];
    const out: CombatEvent[] = [];
    this.speed = speed;
    // Hit-stop only delays when ticks are consumed; the tick sequence and results are unchanged.
    if (this.feel.frozen) return out;
    this.tickProgress += dt * speed * COMBAT.ticksPerSecond;
    while (this.tickProgress >= 1 && !sim.result && !this.feel.frozen) {
      this.tickProgress -= 1;
      const events = sim.step();
      events.forEach((event) => this.handle(event, speed));
      out.push(...events);
    }
    return out;
  }

  /** Lets the UI play Tide Power's visuals on top of the simulated effect. */
  playEvents(events: readonly CombatEvent[], speed: number): void {
    events.forEach((event) => this.handle(event, speed));
  }

  private unit(id: number): CombatUnit | undefined {
    return this.sim?.units.find((entry) => entry.id === id);
  }

  private pointOf(id: number): Point {
    const view = this.views.get(`c:${id}`);
    return view ? { x: view.container.x, y: view.container.y - Math.round(CHEST_HEIGHT * (view.def.look.scale ?? 1)) } : { x: 0, y: 0 };
  }

  private handle(event: CombatEvent, speed: number): void {
    const sim = this.sim;
    if (!sim) return;
    const seconds = (ticks: number): number => ticks / COMBAT.ticksPerSecond / speed;
    switch (event.kind) {
      case EventKind.Spawn: {
        const unit = this.unit(event.id);
        if (unit) this.spawnView(unit);
        this.fx.burst(this.pointOf(event.id), toNumber(TEAM_COLOR.player), 0.6);
        return;
      }
      case EventKind.Move: {
        this.tweens.set(event.id, { from: event.from, to: event.to, start: sim.sim.tick, ticks: event.ticks });
        const from = hexToScreen(this.scene.layout, event.from);
        const to = hexToScreen(this.scene.layout, event.to);
        this.views.get(`c:${event.id}`)?.face(to.x - from.x, (to.y - from.y) / TILT);
        return;
      }
      case EventKind.Attack: {
        const attacker = this.unit(event.id);
        const view = this.views.get(`c:${event.id}`);
        const from = this.pointOf(event.id);
        const to = this.pointOf(event.targetId);
        view?.face(to.x - from.x, (to.y - from.y) / TILT);
        view?.attack();
        const accent = attacker ? toNumber(this.content.units.get(attacker.defId).look.accent) : toNumber(TEAM_COLOR.enemy);
        if (event.ranged) this.fx.projectile(from, to, accent, Math.max(0.06, PROJECTILE_SECONDS / speed));
        return;
      }
      case EventKind.Damage: {
        const at = this.pointOf(event.id);
        this.views.get(`c:${event.id}`)?.flash();
        this.fx.splat(at, DAMAGE_TINT[event.damageType], event.crit ? 1.4 : 1);
        this.fx.number(at, String(event.amount), DAMAGE_TINT[event.damageType], event.crit);
        if (event.crit || event.amount >= BIG_HIT) this.feel.addTrauma(FEEL.shake.traumaPerHit);
        if (event.crit) this.feel.hitStop(FEEL.hitStop.critMs);
        return;
      }
      case EventKind.Heal:
        this.fx.number(this.pointOf(event.id), `+${event.amount}`, HEAL);
        return;
      case EventKind.Shield:
        this.fx.burst(this.pointOf(event.id), SHIELD, 0.7);
        return;
      case EventKind.Cast:
        return this.handleCast(event.id);
      case EventKind.Miss:
        this.fx.number(this.pointOf(event.id), '—', MISS);
        return;
      case EventKind.Death:
        return this.handleDeath(event.id);
      default:
        return this.handleArena(event, sim, seconds);
    }
  }

  /** Casting reuses the attack pose and bursts in the caster's first trait colour. */
  private handleCast(id: number): void {
    const unit = this.unit(id);
    const trait = unit ? this.content.units.get(unit.defId).traits[0] : undefined;
    const color = trait ? toNumber(this.content.traits.get(trait).color) : toNumber(TEAM_COLOR.enemy);
    this.views.get(`c:${id}`)?.attack();
    this.fx.burst(this.pointOf(id), color, 1.2);
  }

  /** Fades a fallen unit out and leaves a dark splat where it stood. */
  private handleDeath(id: number): void {
    if (this.unit(id)?.partId) this.feel.hitStop(FEEL.hitStop.bossPartBreakMs);
    const key = `c:${id}`;
    const view = this.views.get(key);
    this.fx.splat(this.pointOf(id), 0x0d1418, 1.8);
    if (view) {
      this.views.delete(key);
      const plan = view.beginDeath();
      if (plan) this.fx.bits(plan);
      const total = view.deathSeconds(DEATH_FADE);
      this.dying.push({ view, left: total, total });
    }
  }

  /** Board-wide events: hazards, boss telegraphs and phases, and Tide Power. */
  private handleArena(event: CombatEvent, sim: CombatSim, seconds: (ticks: number) => number): void {
    switch (event.kind) {
      case EventKind.Telegraph:
        this.board.addTelegraph(event.hexes, seconds(event.ticks), sim.sim.boss ? dangerTint() : (HAZARD_TINT[event.hazardId] ?? DEFAULT_HAZARD));
        if (sim.sim.boss) this.scene.pulseBoss();
        return;
      case EventKind.Hazard:
        for (const hex of event.hexes) this.fx.burst(hexToScreen(this.scene.layout, hex), HAZARD_TINT[event.hazardId] ?? DEFAULT_HAZARD, 1.1);
        this.feel.addTrauma(sim.sim.boss ? FEEL.shake.traumaPerBossSlam : FEEL.shake.traumaPerHit);
        return;
      case EventKind.Phase:
        this.scene.pulseBoss();
        this.feel.addTrauma(FEEL.shake.traumaPerBossSlam);
        return;
      case EventKind.TidePower:
        for (const unit of sim.units.filter((entry) => entry.alive)) this.fx.burst(this.pointOf(unit.id), toNumber(TEAM_COLOR.player), 1.6);
        this.feel.addTrauma(FEEL.shake.traumaPerHit);
        return;
      default:
        return;
    }
  }

  private positionOf(unit: CombatUnit): Point {
    const tick = (this.sim?.sim.tick ?? 0) + this.tickProgress;
    const { point, done } = tweenedPoint(this.scene.layout, unit, this.tweens.get(unit.id), tick);
    if (done) this.tweens.delete(unit.id);
    return point;
  }

  private frame(realDt: number): void {
    const sim = this.sim;
    this.feel.setEnabled(feelEnabled(this.scene.currentSettings));
    this.board.setCalm(prefersReducedMotion() || this.scene.currentSettings.quality === Quality.Low);
    const dt = this.feel.tick(realDt);
    this.applyShake();
    if (sim) {
      for (const unit of sim.units) {
        const view = this.views.get(`c:${unit.id}`);
        if (!view || !unit.alive) continue;
        view.moveTo(this.positionOf(unit));
        view.setMoving(this.tweens.has(unit.id));
        view.setVitals(vitalsOf(unit));
        view.setStatus(statusGlyphs(unit, sim.sim.tick));
      }
    }
    if (!sim) this.paintBoard();
    const speed = sim ? this.speed : 1;
    this.views.forEach((view) => view.update(dt, speed));
    this.dying = this.dying.filter((entry) => {
      entry.left -= dt;
      entry.view.setDeathProgress(1 - Math.max(0, entry.left) / entry.total);
      entry.view.update(dt, speed);
      if (entry.left > 0) return true;
      entry.view.destroy();
      return false;
    });
    this.fx.update(dt);
    this.board.update(dt, this.scene.layout);
  }

  /** Moves the world layers (not the backdrop) by the whole-pixel shake offset. */
  private applyShake(): void {
    const { x, y } = this.feel.offset();
    for (const layer of [this.board.container, this.scene.units, this.fx.container]) layer.position.set(x, y);
  }

  /** Forge flash on a planned unit (an item was just completed on it). */
  celebrate(uid: number): void {
    const entry = [...this.views].find(([key]) => key.startsWith(`p:${uid}:`));
    if (!entry) return;
    entry[1].flash();
    this.fx.burst({ x: entry[1].container.x, y: entry[1].container.y - CHEST_HEIGHT }, CELEBRATE_TINT, 1.2);
  }

  /** Clears the live combat view (after the result is shown). */
  endCombat(): void {
    this.feel.reset();
    this.clearViews();
    this.sim = null;
  }
}
