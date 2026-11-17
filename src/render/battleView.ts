// Draws the board's units: the plan-phase formation, or a live combat stepped in real time.
import { BOARD } from '../config/balance';
import { COMBAT } from '../config/combat';
import type { Content } from '../core/content';
import { DamageType, StatusKind } from '../core/content/effects';
import type { CombatSim } from '../core/combat/sim';
import { EventKind, Team, type CombatEvent, type CombatUnit, type UnitSpec } from '../core/combat/types';
import type { BoardSlot } from '../core/run/state';
import { HazardId } from '../data/ids';
import { hexEquals, type Hex } from '../utils/hex';
import { BoardView } from './boardView';
import { toNumber } from './color';
import { Fx } from './fx';
import { hexToScreen, lerpPoint, type Point } from './layout';
import type { Scene } from './scene';
import { TEAM_COLOR } from './unitArt';
import { UnitView } from './unitView';

const DAMAGE_TINT: Record<DamageType, number> = { [DamageType.Physical]: 0xffe2b8, [DamageType.Magic]: 0xb89bff, [DamageType.True]: 0xffffff };
const HEAL = 0x6fd08c;
const SHIELD = 0xbfe7ff;
const MISS = 0x9aa5ad;
const HAZARD_TINT: Record<string, number> = {
  [HazardId.Jellyfish]: 0x7df9ff,
  [HazardId.Vent]: 0xff6a1f,
  [HazardId.InkCloud]: 0x161616,
  [HazardId.Lightning]: 0xffd23f,
  [HazardId.KrakenInk]: 0x161616,
  [HazardId.PoisonTide]: 0x39ff9e,
  [HazardId.Whirlpool]: 0x3f7cac,
  [HazardId.SkyLightning]: 0x3df0ff,
  [HazardId.DreamGaze]: 0xb6ff3d,
  [HazardId.Madness]: 0xff3dcb,
};
const DEFAULT_HAZARD = 0xff4d5e;
const STATUS_GLYPH: Record<StatusKind, string> = { [StatusKind.Stun]: '✦', [StatusKind.Blind]: '◐', [StatusKind.Charm]: '♥', [StatusKind.HealBlock]: '✖' };
const DEATH_FADE = 0.45;
const PROJECTILE_SECONDS = 0.18;
const BIG_HIT = 300;

interface Tween {
  from: Hex;
  to: Hex;
  start: number;
  ticks: number;
}

export class BattleView {
  readonly board = new BoardView();
  readonly fx: Fx;
  private views = new Map<string, UnitView>();
  private dying: Array<{ view: UnitView; left: number }> = [];
  private tweens = new Map<number, Tween>();
  private sim: CombatSim | null = null;
  private tickProgress = 0;

  constructor(
    private readonly scene: Scene,
    private readonly content: Content,
  ) {
    this.fx = new Fx(scene);
    scene.board.addChild(this.board.container);
    scene.fx.addChild(this.fx.container);
    this.board.drawGrid(scene.layout);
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
    this.board.drawGrid(this.scene.layout);
    for (const view of this.views.values()) view.applyScale(this.scene.layout.radius, this.scene.preset.spriteResolution);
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
    this.tickProgress += dt * speed * COMBAT.ticksPerSecond;
    while (this.tickProgress >= 1 && !sim.result) {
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
    return view ? { x: view.container.x, y: view.container.y - this.scene.layout.radius * 0.6 } : { x: 0, y: 0 };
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
        this.views.get(`c:${event.id}`)?.face(hexToScreen(this.scene.layout, event.to).x - from.x);
        return;
      }
      case EventKind.Attack: {
        const attacker = this.unit(event.id);
        const tint = toNumber(attacker?.team === Team.Enemy ? TEAM_COLOR.enemy : TEAM_COLOR.player);
        if (event.ranged) this.fx.projectile(this.pointOf(event.id), this.pointOf(event.targetId), tint, Math.max(0.06, PROJECTILE_SECONDS / speed));
        else this.fx.swing(this.pointOf(event.id), this.pointOf(event.targetId), tint);
        return;
      }
      case EventKind.Damage: {
        const at = this.pointOf(event.id);
        this.views.get(`c:${event.id}`)?.flash();
        this.fx.splat(at, DAMAGE_TINT[event.damageType], event.crit ? 1.4 : 1);
        this.fx.number(at, String(event.amount), DAMAGE_TINT[event.damageType], event.crit);
        if (event.crit || event.amount >= BIG_HIT) this.scene.kick(0.5);
        return;
      }
      case EventKind.Heal:
        this.fx.number(this.pointOf(event.id), `+${event.amount}`, HEAL);
        return;
      case EventKind.Shield:
        this.fx.burst(this.pointOf(event.id), SHIELD, 0.7);
        return;
      case EventKind.Cast: {
        const unit = this.unit(event.id);
        const trait = unit ? this.content.units.get(unit.defId).traits[0] : undefined;
        const color = trait ? toNumber(this.content.traits.get(trait).color) : toNumber(TEAM_COLOR.enemy);
        this.views.get(`c:${event.id}`)?.flash();
        this.fx.burst(this.pointOf(event.id), color, 1.2);
        return;
      }
      case EventKind.Miss:
        this.fx.number(this.pointOf(event.id), '—', MISS);
        return;
      case EventKind.Death: {
        const key = `c:${event.id}`;
        const view = this.views.get(key);
        this.fx.splat(this.pointOf(event.id), 0x0d1418, 1.8);
        if (view) {
          this.views.delete(key);
          this.dying.push({ view, left: DEATH_FADE });
        }
        return;
      }
      case EventKind.Telegraph:
        this.board.addTelegraph(event.hexes, seconds(event.ticks), HAZARD_TINT[event.hazardId] ?? DEFAULT_HAZARD);
        if (sim.sim.boss) this.scene.pulseBoss();
        return;
      case EventKind.Hazard:
        for (const hex of event.hexes) this.fx.burst(hexToScreen(this.scene.layout, hex), HAZARD_TINT[event.hazardId] ?? DEFAULT_HAZARD, 1.1);
        this.scene.kick(0.8);
        return;
      case EventKind.Phase:
        this.scene.pulseBoss();
        this.scene.kick(1);
        return;
      case EventKind.TidePower:
        for (const unit of sim.units.filter((entry) => entry.alive)) this.fx.burst(this.pointOf(unit.id), toNumber(TEAM_COLOR.player), 1.6);
        this.scene.kick(0.7);
        return;
      case EventKind.Status:
        return;
    }
  }

  private positionOf(unit: CombatUnit): Point {
    const sim = this.sim;
    const layout = this.scene.layout;
    const tween = this.tweens.get(unit.id);
    if (!sim || !tween || !hexEquals(tween.to, unit.pos)) return hexToScreen(layout, unit.pos);
    const t = Math.min(1, (sim.sim.tick + this.tickProgress - tween.start) / Math.max(1, tween.ticks));
    if (t >= 1) this.tweens.delete(unit.id);
    return lerpPoint(hexToScreen(layout, tween.from), hexToScreen(layout, tween.to), t);
  }

  private frame(dt: number): void {
    const sim = this.sim;
    if (sim) {
      for (const unit of sim.units) {
        const view = this.views.get(`c:${unit.id}`);
        if (!view || !unit.alive) continue;
        view.moveTo(this.positionOf(unit));
        view.setVitals({ hp: unit.hp, maxHp: unit.stats.hp, mana: unit.mana, maxMana: unit.ability ? unit.stats.maxMana : 0, shield: unit.shield });
        const glyphs = (Object.keys(unit.statuses) as StatusKind[]).filter((status) => (unit.statuses[status] ?? 0) > sim.sim.tick);
        view.setStatus(glyphs.map((status) => STATUS_GLYPH[status]).join(''));
      }
    }
    this.views.forEach((view) => view.update(dt));
    this.dying = this.dying.filter((entry) => {
      entry.left -= dt;
      entry.view.container.alpha = Math.max(0, entry.left / DEATH_FADE);
      entry.view.update(dt);
      if (entry.left > 0) return true;
      entry.view.destroy();
      return false;
    });
    this.fx.update(dt);
    this.board.update(dt, this.scene.layout);
  }

  /** Clears the live combat view (after the result is shown). */
  endCombat(): void {
    this.clearViews();
    this.sim = null;
  }
}
