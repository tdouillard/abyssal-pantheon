// Combat effects in native pixels: projectiles, spark bursts, expanding pixel rings and floating numbers.
// Effects advance on a stepped clock (12 fps) for a hand-drawn feel, while units move smoothly.
import { Container, Graphics, Sprite } from 'pixi.js';
import { DISSOLVE } from '../config/postfx';
import type { DissolvePlan } from './filters/dissolvePlan';
import type { Point } from './layout';
import { pixelText } from './pixel/pixelText';
import type { Scene } from './scene';

const STEP = 1 / 12;
const MAX_EFFECTS = 160;
const SPARKS = 9;
const SPARK_SPEED = 40;
const SPARK_GRAVITY = 60;
const RING_POINTS = 24;
const RING_RADIUS = 14;
const ARC_HEIGHT = 10;
const TRAIL = 4;
const NUMBER_RISE = 16;
const NUMBER_DRIFT = 8;
const NUMBER_HOLD = 0.6;

type Node = Graphics | Sprite;

interface Effect {
  node: Node;
  age: number;
  life: number;
  update: (t: number, node: Node) => void;
}

export class Fx {
  readonly container = new Container();
  private effects: Effect[] = [];
  private clock = 0;

  constructor(private readonly scene: Scene) {}

  private add(node: Node, life: number, update: Effect['update']): void {
    if (this.effects.length >= MAX_EFFECTS) {
      node.destroy();
      return;
    }
    this.container.addChild(node);
    this.effects.push({ node, age: 0, life, update });
    update(0, node);
  }

  private additive(g: Graphics): Graphics {
    if (this.scene.preset.glows) g.blendMode = 'add';
    return g;
  }

  /** A pixel bolt with a short trail, arcing slightly. */
  projectile(from: Point, to: Point, tint: number, seconds: number): void {
    this.add(this.additive(new Graphics()), seconds, (t, node) => {
      const g = node as Graphics;
      g.clear();
      for (let i = TRAIL; i >= 0; i--) {
        const k = Math.max(0, t - i * 0.04);
        const x = Math.round(from.x + (to.x - from.x) * k);
        const y = Math.round(from.y + (to.y - from.y) * k - Math.sin(k * Math.PI) * ARC_HEIGHT);
        g.rect(x, y, i === 0 ? 2 : 1, i === 0 ? 2 : 1).fill({ color: i === 0 ? 0xffffff : tint, alpha: 1 - i / (TRAIL + 1) });
      }
    });
  }

  /** Pixel sparks that fly out and fall (hits). */
  splat(at: Point, tint: number, size = 1): void {
    const sparks = Array.from({ length: Math.round(SPARKS * size) }, () => {
      const a = Math.random() * Math.PI * 2;
      const v = SPARK_SPEED * (0.5 + Math.random()) * size;
      return { vx: Math.cos(a) * v, vy: Math.sin(a) * v - SPARK_SPEED * 0.4 };
    });
    const life = 0.35;
    this.add(new Graphics(), life, (t, node) => {
      const g = node as Graphics;
      g.clear();
      const s = t * life;
      sparks.forEach((p, i) => {
        const x = Math.round(at.x + p.vx * s);
        const y = Math.round(at.y + p.vy * s + SPARK_GRAVITY * s * s);
        g.rect(x, y, 1, 1).fill(i % 3 ? tint : 0xffffff);
      });
    });
  }

  /** Expanding ring of pixels (casts, shields, spawns, hazards). */
  burst(at: Point, tint: number, size = 1): void {
    this.add(this.additive(new Graphics()), 0.45, (t, node) => {
      const g = node as Graphics;
      g.clear();
      const r = RING_RADIUS * size * (0.3 + t);
      for (let i = 0; i < RING_POINTS; i++) {
        if ((i + Math.floor(t * 6)) % 3 === 0) continue;
        const a = (i / RING_POINTS) * Math.PI * 2;
        g.rect(Math.round(at.x + Math.cos(a) * r), Math.round(at.y + Math.sin(a) * r * 0.55), 1, 1).fill({ color: tint, alpha: 1 - t * 0.7 });
      }
    });
  }

  /** Pixels shed by a dissolving unit: each leaves when the shader removes it, then drifts up and fades. */
  bits(plan: DissolvePlan): void {
    const { particles } = DISSOLVE;
    const total = DISSOLVE.seconds + particles.life;
    this.add(new Graphics(), total, (t, node) => {
      const g = node as Graphics;
      g.clear();
      const elapsed = t * total;
      for (const bit of plan.bits) {
        const age = elapsed - bit.delay * DISSOLVE.seconds;
        if (age < 0 || age > particles.life) continue;
        const x = Math.round(plan.origin.x + bit.x + bit.vx * age);
        const y = Math.round(plan.origin.y + bit.y + bit.vy * age + 0.5 * particles.gravity * age * age);
        g.rect(x, y, 1, 1).fill({ color: (bit.color[0] << 16) | (bit.color[1] << 8) | bit.color[2], alpha: 1 - age / particles.life });
      }
    });
  }

  /** Floating combat number in the pixel font. */
  number(at: Point, value: string, color: number, big = false): void {
    const sprite = new Sprite(pixelText(value, `#${color.toString(16).padStart(6, '0')}`));
    sprite.anchor.set(0.5);
    sprite.scale.set(big ? 2 : 1);
    const drift = Math.round((Math.random() - 0.5) * NUMBER_DRIFT * 2);
    this.add(sprite, 0.8, (t, node) => {
      node.position.set(Math.round(at.x + drift * t), Math.round(at.y - NUMBER_RISE * t));
      node.alpha = t < NUMBER_HOLD ? 1 : 1 - (t - NUMBER_HOLD) / (1 - NUMBER_HOLD);
    });
  }

  update(dt: number): void {
    this.clock += dt;
    if (this.clock < STEP) return;
    const elapsed = Math.floor(this.clock / STEP) * STEP;
    this.clock -= elapsed;
    for (const effect of this.effects) {
      effect.age += elapsed;
      effect.update(Math.min(1, effect.age / effect.life), effect.node);
    }
    const done = this.effects.filter((effect) => effect.age >= effect.life);
    this.effects = this.effects.filter((effect) => effect.age < effect.life);
    for (const { node } of done) node.destroy();
  }

  clear(): void {
    this.effects.forEach(({ node }) => node.destroy());
    this.effects = [];
  }
}
