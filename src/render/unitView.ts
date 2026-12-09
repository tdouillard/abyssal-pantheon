// One unit on the board: pixel ring, animated 8-direction sprite, glow, HP/mana bar, star pips and status icons.
import { Container, Graphics, Sprite } from 'pixi.js';
import type { UnitDef } from '../core/content/unit';
import { MS_PER_SECOND } from '../config/feel';
import { BLOOM, DISSOLVE, PostFxEffect } from '../config/postfx';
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
import { ringTexture, TEAM_COLOR } from './unitArt';

const INK = 0x0d1418;
const MANA = 0x7fc8ff;
const SHIELD = 0xe8f4ff;
const STAR = 0xf2cc6b;
const BAR = { width: 28, hp: 3, mana: 1, gap: 6 } as const;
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
const HP_TICK = 1000;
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

function sameVitals(a: Vitals | null, b: Vitals | null): boolean {
  if (!a || !b) return a === b;
  return a.hp === b.hp && a.maxHp === b.maxHp && a.mana === b.mana && a.maxMana === b.maxMana && a.shield === b.shield;
}

export class UnitView {
  readonly container = new Container();
  private readonly ring = new Sprite();
  private readonly body = new Sprite();
  private readonly flashOverlay = new Sprite();
  private readonly glow = new Graphics();
  /** Emissive marks for the bloom pass; lives in the scene's emissive layer, not in `container`. */
  private readonly emissive = new Graphics();
  private readonly bars = new Graphics();
  private readonly status = new Sprite();
  private readonly rim: Rgb;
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
  ) {
    this.rim = hexToRgb(enemy ? TEAM_COLOR.enemy : TEAM_COLOR.player);
    this.facing = enemy ? Facing.South : Facing.North;
    this.glow.blendMode = 'add';
    this.flashOverlay.alpha = 0;
    this.status.anchor.set(0.5, 1);
    this.container.addChild(this.ring, this.glow, this.body, this.flashOverlay, this.bars, this.status);
    scene.postfx.bloom.units.addChild(this.emissive);
    this.relayout(scene.layout.radius);
    this.refreshFrame();
  }

  private get scale(): number {
    return this.def.look.scale ?? 1;
  }

  /** Resizes the base ring for the current hex size. */
  relayout(hexRadius: number): void {
    const rx = Math.round(hexRadius * RING_WIDTH * Math.min(1.6, this.scale));
    this.ring.texture = ringTexture(this.enemy, rx, Math.max(2, Math.round(rx * RING_SQUASH)));
    this.ring.anchor.set(0.5);
    this.drawBars();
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

  private applySquash(dtMs: number): void {
    if (this.squashMs === null) return;
    this.squashMs += dtMs;
    const { x, y } = squashScale(this.squashMs);
    for (const sprite of [this.body, this.flashOverlay]) sprite.scale.set(x, y);
    if (x === 1) this.squashMs = null;
  }

  /** Redraws the bars only when a value changed: rebuilding a Graphics every frame was the top per-frame allocator. */
  setVitals(vitals: Vitals | null): void {
    if (sameVitals(this.vitals, vitals)) return;
    this.vitals = vitals ? { ...vitals } : null;
    this.drawBars();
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
    this.ring.visible = this.scene.hasEffect(PostFxEffect.Ring);
    this.refreshFrame();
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

  private drawBars(): void {
    const g = this.bars;
    g.clear();
    const top = -Math.round(UNIT_HEIGHT * this.scale) - BAR.gap;
    const x = -BAR.width / 2;
    for (let i = 0; i < this.star; i++) {
      const sx = (i - (this.star - 1) / 2) * 6;
      g.rect(sx - 1, top - 4, 3, 1).fill(STAR);
      g.rect(sx, top - 5, 1, 3).fill(STAR);
    }
    this.status.position.set(0, top - 6);
    const v = this.vitals;
    if (!v) return;
    const total = Math.max(v.maxHp, v.hp + v.shield);
    const hpW = Math.round((BAR.width * v.hp) / total);
    const shieldW = Math.round((BAR.width * v.shield) / total);
    g.rect(x - 1, top - 1, BAR.width + 2, BAR.hp + BAR.mana + 3).fill(INK);
    g.rect(x, top, hpW, BAR.hp).fill(toNumber(this.enemy ? TEAM_COLOR.enemy : TEAM_COLOR.player));
    if (shieldW > 0) g.rect(x + hpW, top, shieldW, BAR.hp).fill(SHIELD);
    for (let hp = HP_TICK; hp < v.maxHp; hp += HP_TICK) g.rect(x + Math.round((BAR.width * hp) / total), top, 1, BAR.hp).fill(INK);
    if (v.maxMana > 0) g.rect(x, top + BAR.hp + 1, Math.round((BAR.width * Math.min(v.mana, v.maxMana)) / v.maxMana), BAR.mana).fill(MANA);
  }

  destroy(): void {
    this.emissive.destroy();
    this.dissolve?.filter.destroy();
    this.container.destroy({ children: true });
  }
}
