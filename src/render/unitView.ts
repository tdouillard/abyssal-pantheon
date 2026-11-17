// One unit on the board: team ring, painted body, HP/mana/shield bars, star pips and status glyphs.
import { Container, Graphics, Sprite, Text } from 'pixi.js';
import type { UnitDef } from '../core/content/unit';
import { toNumber } from './color';
import type { Point } from './layout';
import type { Scene } from './scene';
import { RING_PAINTED_RADIUS, ringTexture, TEAM_COLOR, unitArt } from './unitArt';

const INK = 0x0d1418;
const MANA = 0x7fc8ff;
const SHIELD = 0xe8f4ff;
const BRASS = 0xf2cc6b;
/** Sprites were painted for a hex radius of about 50 px. */
const PAINTED_HEX_RADIUS = 50;
const BAR = { width: 0.62, height: 0.09, manaHeight: 0.045, gap: 0.03 } as const;
const BREATHE_SPEED = 2.2;
const BREATHE_AMOUNT = 0.018;
const FLASH_DECAY = 6;

export interface Vitals {
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  shield: number;
}

export class UnitView {
  readonly container = new Container();
  private readonly ring: Sprite;
  private readonly body: Sprite;
  /** Additive copy of the body, faded in for hit flashes. */
  private readonly glint: Sprite;
  private readonly bars = new Graphics();
  private readonly stars: Text;
  private readonly status: Text;
  private flashLeft = 0;
  private phase = Math.random() * Math.PI * 2;
  private radius = PAINTED_HEX_RADIUS;
  /** Height of the sprite above its feet, in screen pixels. */
  private bodyHeight = 0;
  private anchorY = 1;
  private baseScale = 1;
  private vitals: Vitals | null = null;

  constructor(
    scene: Scene,
    readonly def: UnitDef,
    readonly enemy: boolean,
    star: number,
  ) {
    const art = unitArt(scene.textures, def, enemy, scene.preset.spriteResolution);
    this.ring = new Sprite(ringTexture(scene.textures, enemy));
    this.ring.anchor.set(0.5);
    this.body = new Sprite(art.texture);
    this.body.anchor.set(art.anchorX, art.anchorY);
    this.anchorY = art.anchorY;
    this.glint = new Sprite(art.texture);
    this.glint.anchor.set(art.anchorX, art.anchorY);
    this.glint.blendMode = 'add';
    this.glint.alpha = 0;
    this.stars = new Text({
      text: '★'.repeat(star),
      style: { fontFamily: 'Georgia, serif', fontSize: 14, fontWeight: 'bold', fill: BRASS, stroke: { color: INK, width: 3 } },
    });
    this.stars.anchor.set(0.5, 1);
    this.status = new Text({ text: '', style: { fontSize: 14, fill: 0xffffff, stroke: { color: INK, width: 3 } } });
    this.status.anchor.set(0.5, 1);
    this.container.addChild(this.ring, this.body, this.glint, this.bars, this.stars, this.status);
    this.applyScale(scene.layout.radius, scene.preset.spriteResolution);
  }

  /** Rescales for the current hex size. */
  applyScale(hexRadius: number, resolution: number): void {
    this.radius = hexRadius;
    const unitScale = hexRadius / PAINTED_HEX_RADIUS;
    this.baseScale = unitScale / resolution;
    this.body.scale.set(this.baseScale);
    this.ring.scale.set((hexRadius * 0.62) / RING_PAINTED_RADIUS);
    this.bodyHeight = this.body.height * this.anchorY;
    this.drawBars();
  }

  moveTo(point: Point): void {
    this.container.position.set(point.x, point.y);
    this.container.zIndex = point.y;
  }

  /** Mirrors the sprite so the unit faces the direction it walks. */
  face(dx: number): void {
    if (Math.abs(dx) < 1) return;
    this.body.scale.x = Math.abs(this.body.scale.x) * (dx < 0 ? -1 : 1) * (this.enemy ? -1 : 1);
  }

  setVitals(vitals: Vitals | null): void {
    this.vitals = vitals;
    this.drawBars();
  }

  setStatus(glyphs: string): void {
    this.status.text = glyphs;
  }

  /** Brief white-hot flash on hits and casts. */
  flash(): void {
    this.flashLeft = 1;
  }

  setGhost(ghost: boolean): void {
    this.container.alpha = ghost ? 0.35 : 1;
  }

  update(dt: number): void {
    this.phase += dt * BREATHE_SPEED;
    this.body.scale.y = this.baseScale * (1 + Math.sin(this.phase) * BREATHE_AMOUNT);
    this.flashLeft = Math.max(0, this.flashLeft - dt * FLASH_DECAY);
    this.glint.alpha = this.flashLeft * 0.8;
    this.glint.scale.copyFrom(this.body.scale);
  }

  private drawBars(): void {
    const g = this.bars;
    g.clear();
    const r = this.radius;
    const top = -this.bodyHeight - r * BAR.gap * 4;
    this.stars.position.set(0, top - r * BAR.height);
    this.stars.style.fontSize = Math.max(10, r * 0.3);
    this.status.position.set(0, top - r * 0.45);
    this.status.style.fontSize = Math.max(10, r * 0.3);
    const v = this.vitals;
    if (!v) return;
    const w = r * BAR.width * 2;
    const h = r * BAR.height;
    const x = -w / 2;
    const team = toNumber(this.enemy ? TEAM_COLOR.enemy : TEAM_COLOR.player);
    const total = Math.max(v.maxHp, v.hp + v.shield);
    g.rect(x - 2, top - 2, w + 4, h + r * BAR.manaHeight + 6).fill({ color: INK, alpha: 0.9 });
    g.rect(x, top, (w * v.hp) / total, h).fill(team);
    if (v.shield > 0) g.rect(x + (w * v.hp) / total, top, (w * v.shield) / total, h).fill(SHIELD);
    const ticks = Math.floor(v.maxHp / 1000);
    for (let i = 1; i <= ticks; i++) g.rect(x + (w * i * 1000) / total, top, 1, h).fill({ color: INK, alpha: 0.6 });
    if (v.maxMana > 0) g.rect(x, top + h + 2, (w * Math.min(v.mana, v.maxMana)) / v.maxMana, r * BAR.manaHeight).fill(MANA);
  }

  destroy(): void {
    this.container.destroy({ children: true });
  }
}
