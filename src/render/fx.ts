// Combat effects: projectiles, painted smears, ink splats, bursts and floating numbers.
// Effects advance on a stepped clock (12 fps) for a hand-drawn feel, while units move smoothly.
import { Container, Sprite, Text, type Texture } from 'pixi.js';
import { AssetFolder, assetKey, FxAsset } from '../assets/manifest';
import type { Point } from './layout';
import { paintGlow, paintInkSplat, paintSmear } from './paint/fxTextures';
import type { Scene } from './scene';

const STEP = 1 / 12;
const GLOW_SIZE = 64;
const INK_SIZE = 96;
const SMEAR_SIZE = 96;
const INK_SEED = 11;
const MAX_NUMBERS = 48;

interface Effect {
  node: Sprite | Text;
  age: number;
  life: number;
  update: (t: number, node: Sprite | Text) => void;
}

export class Fx {
  readonly container = new Container();
  private effects: Effect[] = [];
  private clock = 0;
  private readonly glow: Texture;
  private readonly ink: Texture;
  private readonly smear: Texture;
  private readonly numbers: Text[] = [];

  constructor(private readonly scene: Scene) {
    this.glow = scene.textures.get(assetKey(AssetFolder.Fx, FxAsset.Glow), () => paintGlow(GLOW_SIZE));
    this.ink = scene.textures.get(assetKey(AssetFolder.Fx, FxAsset.Ink), () => paintInkSplat(INK_SIZE, INK_SEED));
    this.smear = scene.textures.get(assetKey(AssetFolder.Fx, FxAsset.Smear), () => paintSmear(SMEAR_SIZE));
  }

  private get scale(): number {
    return this.scene.layout.radius / 50;
  }

  private add(node: Sprite | Text, life: number, update: Effect['update']): void {
    this.container.addChild(node);
    this.effects.push({ node, age: 0, life, update });
    update(0, node);
  }

  private sprite(texture: Texture, tint: number, additive: boolean): Sprite {
    const sprite = new Sprite(texture);
    sprite.anchor.set(0.5);
    sprite.tint = tint;
    if (additive && this.scene.preset.glows) sprite.blendMode = 'add';
    return sprite;
  }

  projectile(from: Point, to: Point, tint: number, seconds: number): void {
    const s = this.scale;
    this.add(this.sprite(this.glow, tint, true), seconds, (t, node) => {
      node.position.set(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * 18 * s);
      node.scale.set(0.35 * s);
    });
  }

  /** Painted smear frame for melee swings. */
  swing(at: Point, toward: Point, tint: number): void {
    const s = this.scale;
    const angle = Math.atan2(toward.y - at.y, toward.x - at.x);
    this.add(this.sprite(this.smear, tint, true), 0.25, (t, node) => {
      node.position.set(at.x + Math.cos(angle) * 20 * s, at.y + Math.sin(angle) * 20 * s);
      node.rotation = angle + t * 0.8;
      node.scale.set(0.8 * s);
      node.alpha = 1 - t;
    });
  }

  /** Ink splat on hit. */
  splat(at: Point, tint: number, size = 1): void {
    const s = this.scale * size;
    const spin = Math.random() * Math.PI * 2;
    this.add(this.sprite(this.ink, tint, false), 0.4, (t, node) => {
      node.position.set(at.x, at.y);
      node.rotation = spin;
      node.scale.set((0.3 + t * 0.35) * s, (0.3 + t * 0.35) * s * 0.7);
      node.alpha = 0.85 * (1 - t);
    });
  }

  /** Expanding glow ring (casts, heals, phase changes). */
  burst(at: Point, tint: number, size = 1): void {
    const s = this.scale * size;
    this.add(this.sprite(this.glow, tint, true), 0.5, (t, node) => {
      node.position.set(at.x, at.y);
      node.scale.set((0.5 + t * 1.5) * s, (0.5 + t * 1.5) * s * 0.6);
      node.alpha = 0.9 * (1 - t);
    });
  }

  /** Floating combat number. Text objects are pooled because creating them is costly. */
  number(at: Point, value: string, color: number, big = false): void {
    if (this.effects.length > MAX_NUMBERS * 3) return;
    const text = this.numbers.pop() ?? new Text({ text: '', style: { fontFamily: 'Georgia, serif', fontWeight: 'bold', fontSize: 16, stroke: { color: 0x0d1418, width: 4 } } });
    text.text = value;
    text.style.fill = color;
    text.style.fontSize = (big ? 22 : 15) * Math.max(0.8, this.scale);
    text.anchor.set(0.5);
    text.alpha = 1;
    const drift = (Math.random() - 0.5) * 24;
    this.add(text, 0.8, (t, node) => {
      node.position.set(at.x + drift * t, at.y - 30 * this.scale - t * 34 * this.scale);
      node.alpha = t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4;
    });
  }

  update(dt: number): void {
    this.clock += dt;
    const stepped = this.clock >= STEP;
    if (!stepped) return;
    const elapsed = Math.floor(this.clock / STEP) * STEP;
    this.clock -= elapsed;
    for (const effect of this.effects) {
      effect.age += elapsed;
      effect.update(Math.min(1, effect.age / effect.life), effect.node);
    }
    const done = this.effects.filter((effect) => effect.age >= effect.life);
    this.effects = this.effects.filter((effect) => effect.age < effect.life);
    for (const { node } of done) {
      this.container.removeChild(node);
      if (node instanceof Text && this.numbers.length < MAX_NUMBERS) this.numbers.push(node);
      else node.destroy();
    }
  }

  clear(): void {
    this.effects.forEach(({ node }) => node.destroy());
    this.effects = [];
  }
}
