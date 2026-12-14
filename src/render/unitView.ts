// One unit on the board: pixel ring, animated 8-direction sprite, glow, HP/mana bar, star pips and status icons.
import { Container, Graphics, Sprite } from 'pixi.js';
import type { UnitDef } from '../core/content/unit';
import type { TraitDef } from '../core/content/trait';
import { MS_PER_SECOND } from '../config/feel';
import { BLOOM, DISSOLVE, PostFxEffect } from '../config/postfx';
import { AuraKind, BAR, MARK, type StarStyle } from '../config/art';
import { hexToRgb, type Rgb } from '../utils/color';
import { toNumber } from './color';
import { feelEnabled, squashScale } from './feel';
import { DissolveFilter } from './filters/dissolveFilter';
import { planDissolve, type DissolvePlan } from './filters/dissolvePlan';
import type { Point } from './layout';
import { pixelText } from './pixel/pixelText';
import { AnimState, animLength, frameAt } from './pixel/poses';
import { Facing, facingOf, flashTexture, unitFrame, type UnitFrame } from './pixel/spriteCache';
import type { Scene } from './scene';
import { starStyleOf } from './starStyle';
import { ringTexture, TEAM_COLOR } from './unitArt';
import { drawVitalBars, sameVitals } from './unitBars';
import { auraPulse, badgeRowTop, drawAura, drawItemMarks, drawStars, itemMarkColor } from './unitMarks';
import { TraitBadges } from './traitBadges';

/** Unit height at scale 1, used to place the bar above the head. */
const UNIT_HEIGHT = 62;
const RING_WIDTH = 0.48;
const RING_SQUASH = 0.4;
const FLASH_SECONDS = 0.09;
const FLASH_ALPHA = 0.75;
const GHOST_ALPHA = 0.35;
const GLOW_STEPS = [
  [1, 0.07],
  [0.6, 0.09],
  [0.3, 0.12],
] as const;
const DISSOLVE_SEEDS = 64;
let dissolveSeed = 0;
/** Attacks start part-way through the wind-up so the blow lands soon after the combat event. */
const ATTACK_START_MS = 210;

export interface Vitals {
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  shield: number;
}

export class UnitView {
  readonly container = new Container();
  private readonly ring = new Sprite();
  private readonly body = new Sprite();
  private readonly flashOverlay = new Sprite();
  private readonly glow = new Graphics();
  /** Emissive marks for the bloom pass; lives in the scene's emissive layer, not in `container`. */
  private readonly emissive = new Graphics();
  /** Star aura on the ground under the feet; drawn beneath the ring. */
  private readonly aura = new Graphics();
  /** Bars, star pips, item and trait marks: one Graphics so they hide together on death. */
  private readonly bars = new Graphics();
  /** A sibling of the bars, not a child: Pixi v8 Graphics cannot hold children. */
  private readonly traits = new TraitBadges();
  private readonly status = new Sprite();
  private readonly rim: Rgb;
  private readonly starStyle: StarStyle;
  private itemColors: number[] = [];
  private ringRx = 0;
  private ringRy = 0;
  private auraClock = 0;
  private facing: number;
  private state: AnimState = AnimState.Idle;
  private time = Math.random() * animLength(AnimState.Idle);
  private moving = false;
  private flashLeft = 0;
  private shown: UnitFrame | null = null;
  private shownFlash = false;
  private shownBloom = false;
  private vitals: Vitals | null = null;
  private squashMs: number | null = null;
  private dissolve: DissolveFilter | null = null;
  private dissolveSeed = 0;

  constructor(
    private readonly scene: Scene,
    readonly def: UnitDef,
    readonly enemy: boolean,
    private readonly star: number,
    /** The unit's traits, one badge each. */
    private readonly traitDefs: readonly TraitDef[],
  ) {
    this.starStyle = starStyleOf(star);
    this.rim = hexToRgb(enemy ? TEAM_COLOR.enemy : TEAM_COLOR.player);
    this.facing = enemy ? Facing.South : Facing.North;
    this.glow.blendMode = 'add';
    this.aura.blendMode = 'add';
    this.flashOverlay.alpha = 0;
    this.status.anchor.set(0.5, 1);
    this.container.addChild(this.aura, this.ring, this.glow, this.body, this.flashOverlay, this.bars, this.traits.container, this.status);
    scene.postfx.bloom.units.addChild(this.emissive);
    this.relayout(scene.layout.radius);
    this.refreshFrame();
  }

  /** Sprite scale of the star level times the unit's own look scale. */
  private get scale(): number {
    return (this.def.look.scale ?? 1) * this.starStyle.scale;
  }

  /** Resizes the base ring and aura for the current hex size. */
  relayout(hexRadius: number): void {
    const rx = Math.round(hexRadius * RING_WIDTH * Math.min(1.6, this.def.look.scale ?? 1));
    this.ringRx = rx;
    this.ringRy = Math.max(2, Math.round(rx * RING_SQUASH));
    this.ring.texture = ringTexture(this.enemy, this.ringRx, this.ringRy);
    this.ring.anchor.set(0.5);
    drawAura(this.aura, this.starStyle.aura, this.ringRx, this.ringRy);
    this.drawMarks();
  }

  /** Item squares above the bar; redraws only when the item list changes (planning phase edits). */
  setItems(itemIds: readonly string[]): void {
    const colors = itemIds.map(itemMarkColor);
    if (colors.length === this.itemColors.length && colors.every((color, i) => color === this.itemColors[i])) return;
    this.itemColors = colors;
    this.drawMarks();
  }

  moveTo(point: Point): void {
    this.container.position.set(Math.round(point.x), Math.round(point.y));
    this.emissive.position.copyFrom(this.container.position);
    this.container.zIndex = point.y;
  }

  /** Turns toward a screen-space direction (8 facings). */
  face(dx: number, dy: number): void {
    if (Math.abs(dx) + Math.abs(dy) < 1) return;
    this.facing = facingOf(dx, dy);
  }

  setMoving(moving: boolean): void {
    if (moving === this.moving) return;
    this.moving = moving;
    if (this.state !== AnimState.Attack) this.play(moving ? AnimState.Walk : AnimState.Idle);
  }

  /** Plays the attack (or cast) once, then returns to idle or walking. */
  attack(): void {
    this.play(AnimState.Attack, ATTACK_START_MS);
    if (feelEnabled(this.scene.currentSettings)) this.squashMs = 0;
  }

  /** Applies the attack squash (if any) on top of the star scale. */
  private applySquash(dtMs: number): void {
    let x = 1;
    let y = 1;
    if (this.squashMs !== null) {
      this.squashMs += dtMs;
      ({ x, y } = squashScale(this.squashMs));
      if (x === 1) this.squashMs = null;
    }
    const star = this.starStyle.scale;
    for (const sprite of [this.body, this.flashOverlay]) sprite.scale.set(x * star, y * star);
  }

  /** Redraws the bars only when a value changed: rebuilding a Graphics every frame was the top per-frame allocator. */
  setVitals(vitals: Vitals | null): void {
    if (sameVitals(this.vitals, vitals)) return;
    this.vitals = vitals ? { ...vitals } : null;
    this.drawMarks();
  }

  setStatus(glyphs: string): void {
    this.status.texture = glyphs ? pixelText(glyphs, '#ffffff') : pixelText('', '#ffffff');
    this.status.visible = glyphs.length > 0;
  }

  /** Brief white flash on hits. */
  flash(): void {
    this.flashLeft = FLASH_SECONDS;
  }

  setGhost(ghost: boolean): void {
    this.container.alpha = ghost ? GHOST_ALPHA : 1;
    this.emissive.alpha = this.container.alpha;
  }

  /** Starts the death animation. Returns the particles to shed when the dissolve effect runs, else null (plain fade). */
  beginDeath(): DissolvePlan | null {
    this.bars.visible = false;
    this.traits.container.visible = false;
    this.aura.visible = false;
    this.status.visible = false;
    this.flashOverlay.visible = false;
    if (!this.scene.hasEffect(PostFxEffect.Dissolve) || !this.shown) return null;
    this.dissolveSeed = dissolveSeed++ % DISSOLVE_SEEDS;
    this.dissolve = new DissolveFilter(this.dissolveSeed);
    this.body.filters = [this.dissolve.filter];
    return planDissolve(this.shown, this.container.position, this.dissolveSeed);
  }

  /** Seconds a death takes: the dissolve runs longer than the plain fade. */
  deathSeconds(fade: number): number {
    return this.scene.hasEffect(PostFxEffect.Dissolve) ? DISSOLVE.seconds : fade;
  }

  /** Death progress 0..1: drives the dissolve amount, or fades the whole unit. */
  setDeathProgress(progress: number): void {
    this.emissive.alpha = 1 - progress;
    if (this.dissolve) this.dissolve.setAmount(progress);
    else this.container.alpha = 1 - progress;
  }

  /** Advances the animation; `speed` is the combat speed multiplier. */
  update(dt: number, speed = 1): void {
    this.time += dt * 1000 * speed;
    if (this.state === AnimState.Attack && this.time >= animLength(AnimState.Attack)) this.play(this.moving ? AnimState.Walk : AnimState.Idle);
    this.flashLeft = Math.max(0, this.flashLeft - dt);
    this.applySquash(dt * MS_PER_SECOND);
    this.updateAura(dt);
    this.ring.visible = this.scene.hasEffect(PostFxEffect.Ring);
    this.refreshFrame();
  }

  /** The gold aura breathes on Medium and High; Low keeps it steady. */
  private updateAura(dt: number): void {
    if (this.starStyle.aura !== AuraKind.Gold || !this.scene.preset.glows) return;
    this.auraClock += dt;
    this.aura.alpha = auraPulse(this.auraClock);
  }

  private play(state: AnimState, startMs = 0): void {
    this.state = state;
    this.time = startMs;
  }

  private refreshFrame(): void {
    const index = frameAt(this.state, this.time, this.state !== AnimState.Attack);
    const frame = unitFrame(this.def, this.scene.hasEffect(PostFxEffect.Rim) ? this.rim : null, this.facing, this.state, index);
    const flashing = this.flashLeft > 0;
    const bloom = this.scene.hasEffect(PostFxEffect.Bloom);
    if (frame === this.shown && flashing === this.shownFlash && bloom === this.shownBloom) return;
    this.shown = frame;
    this.shownFlash = flashing;
    this.shownBloom = bloom;
    for (const sprite of [this.body, this.flashOverlay]) sprite.anchor.set(frame.box.ox / frame.box.size, frame.box.oy / frame.box.size);
    this.body.texture = frame.texture;
    this.flashOverlay.texture = flashing ? flashTexture(frame) : frame.texture;
    this.flashOverlay.alpha = flashing ? FLASH_ALPHA : 0;
    this.drawGlow(frame);
  }

  /** Marks emissive parts for the bloom pass (High), or draws the local stepped halo (Medium). */
  private drawGlow(frame: UnitFrame): void {
    const g = this.glow;
    g.clear();
    this.emissive.clear();
    if (this.scene.hasEffect(PostFxEffect.Bloom)) return this.drawEmissive(frame);
    if (!this.scene.preset.glows) return;
    for (const glow of frame.glows) {
      const x = Math.round(glow.x - frame.box.ox);
      const y = Math.round(glow.y - frame.box.oy);
      const color = (glow.color[0] << 16) | (glow.color[1] << 8) | glow.color[2];
      for (const [size, alpha] of GLOW_STEPS) g.circle(x, y, Math.max(1, Math.round(glow.r * size))).fill({ color, alpha });
    }
  }

  /** One mark per emissive part, exactly one bloom texel so the blur and steps give the halo its size. */
  private drawEmissive(frame: UnitFrame): void {
    for (const glow of frame.glows) {
      const size = BLOOM.downscale;
      const x = Math.round(glow.x - frame.box.ox - size / 2);
      const y = Math.round(glow.y - frame.box.oy - size / 2);
      this.emissive.rect(x, y, size, size).fill((glow.color[0] << 16) | (glow.color[1] << 8) | glow.color[2]);
    }
  }

  /** Redraws every mark from the current state: stars, items, bars and trait pips, stacked above the head. */
  private drawMarks(): void {
    const g = this.bars;
    g.clear();
    const top = -Math.round(UNIT_HEIGHT * this.scale) - BAR.lift;
    const itemY = top - BAR.backing - MARK.itemGap - MARK.itemSize;
    const starY = itemY - MARK.starGap;
    drawStars(g, this.star, starY);
    drawItemMarks(g, this.itemColors, itemY);
    if (this.vitals) drawVitalBars(g, this.vitals, top, toNumber(this.enemy ? TEAM_COLOR.enemy : TEAM_COLOR.player));
    this.traits.set(this.traitDefs, starY);
    this.status.position.set(0, badgeRowTop(starY) - MARK.badgeRise);
  }

  destroy(): void {
    this.emissive.destroy();
    // Detach only: destroying the filter would free its cached GL program shared with other dissolves.
    this.body.filters = [];
    this.container.destroy({ children: true });
  }
}
