// Draws the board's units: the plan-phase formation, or a live combat stepped in real time.
import { BOSS_TILE_ALPHA } from '../config/art';
import { COMBAT } from '../config/combat';
import { FEEL } from '../config/feel';
import type { Content } from '../core/content';
import { statusGlyphs, tweenedPoint, vitalsOf, type Tween } from './battleSync';
import { handleArenaEvent, type ArenaTarget } from './arenaEvents';
import { DyingUnits } from './dyingUnits';
import { DAMAGE_TINT, HEAL, MISS, SHIELD } from './fxPalette';
import type { CombatSim } from '../core/combat/sim';
import { EventKind, Team, type CombatEvent, type CombatUnit, type UnitSpec } from '../core/combat/types';
import type { Stats } from '../core/content/stats';
import type { BoardSlot, UnitInstance } from '../core/run/state';
import { BoardView } from './boardView';
import { applyPlan } from './planRoster';
import { RangeOverlay } from './rangeOverlay';
import { Quality } from '../config/settings';
import { prefersReducedMotion } from '../utils/motion';
import { toNumber } from './color';
import { Feel, feelEnabled } from './feel';
import { Fx } from './fx';
import { hexToScreen, TILT, type Point } from './layout';
import type { Scene } from './scene';
import { TEAM_COLOR } from './unitArt';
import { ensureUnitView } from './unitViews';
import type { UnitView } from './unitView';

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
  private readonly dying = new DyingUnits();
  private tweens = new Map<number, Tween>();
  private sim: CombatSim | null = null;
  private tickProgress = 0;
  private speed = 1;
  private readonly feel = new Feel();
  private readonly arena: ArenaTarget;
  private readonly range: RangeOverlay;

  constructor(
    private readonly scene: Scene,
    private readonly content: Content,
  ) {
    this.range = new RangeOverlay(this.board);
    this.fx = new Fx(scene);
    this.arena = { board: this.board, fx: this.fx, feel: this.feel, scene, pointOf: (id) => this.pointOf(id) };
    scene.board.addChild(this.board.container);
    scene.fx.addChild(this.fx.container);
    this.setVisible(false);
    scene.onTick((dt) => this.frame(dt));
  }

  /** Deck mode: the ship's deck replaces the cave ground under the same units and HUD. Idempotent. */
  setDeck(on: boolean): void {
    this.scene.setDeck(on);
    this.board.setGroundVisible(!on);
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
    this.dying.clear();
    this.tweens.clear();
    this.fx.clear();
    this.board.clearTelegraphs();
  }

  private ensure(key: string, defId: string, enemy: boolean, star: number): UnitView {
    return ensureUnitView(this.views, this.scene, this.content, key, defId, enemy, star);
  }

  /**
   * Shows the player's formation and, when known, the enemy wave. `hiddenUid` is being dragged.
   * `statsOf` gives each player unit's final stats, for full bars and the attack range.
   */
  showPlan(board: readonly BoardSlot[], enemies: readonly UnitSpec[] | null, hiddenUid: number | null, statsOf?: (unit: UnitInstance) => Stats): void {
    this.sim = null;
    applyPlan(
      { layout: this.scene.layout, content: this.content, rule: this.scene.zone?.rule, range: this.range, views: this.views, ensure: (key, defId, enemy, star) => this.ensure(key, defId, enemy, star) },
      board,
      enemies,
      hiddenUid,
      statsOf,
    );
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
    view.setItems(unit.itemIds);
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
        return handleArenaEvent(this.arena, event, sim, seconds);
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
      this.dying.add(view, total);
    }
  }

  private positionOf(unit: CombatUnit): Point {
    const tick = (this.sim?.sim.tick ?? 0) + this.tickProgress;
    const { point, done } = tweenedPoint(this.scene.layout, unit, this.tweens.get(unit.id), tick);
    if (done) this.tweens.delete(unit.id);
    return point;
  }

  private frame(realDt: number): void {
    this.board.setTileAlpha(this.scene.hasBoss ? BOSS_TILE_ALPHA : 1);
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
    this.dying.update(dt, speed);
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

  /** Shows a planned unit's attack range (null clears it). Ranges only exist on the plan board, never in combat. */
  showRange(uid: number | null): void {
    this.range.show(this.sim ? null : uid);
  }

  /** Clears the live combat view (after the result is shown). */
  endCombat(): void {
    this.feel.reset();
    this.clearViews();
    this.sim = null;
  }
}
