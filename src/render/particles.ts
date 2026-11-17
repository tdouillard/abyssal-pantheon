// Marine snow and rising bubbles: cheap pooled sprites drifting over the scene.
import { Container, Sprite, type Texture } from 'pixi.js';
import { paintRng } from './color';

interface Mote {
  sprite: Sprite;
  vx: number;
  vy: number;
  wobble: number;
}

const BUBBLE_SHARE = 0.15;
const SNOW_SPEED = 9;
const BUBBLE_SPEED = -26;

export class Particles {
  readonly container = new Container();
  private motes: Mote[] = [];
  private time = 0;
  private readonly rand = paintRng(7);

  constructor(
    private readonly speck: Texture,
    private readonly bubble: Texture,
  ) {}

  /** Rebuilds the pool for a new count and screen size. */
  configure(count: number, width: number, height: number, tint: number): void {
    this.motes.forEach((mote) => mote.sprite.destroy());
    this.motes = [];
    for (let i = 0; i < count; i++) {
      const isBubble = this.rand() < BUBBLE_SHARE;
      const sprite = new Sprite(isBubble ? this.bubble : this.speck);
      sprite.anchor.set(0.5);
      sprite.scale.set(isBubble ? 0.25 + this.rand() * 0.35 : 0.15 + this.rand() * 0.3);
      sprite.alpha = 0.2 + this.rand() * 0.45;
      sprite.tint = isBubble ? 0xffffff : tint;
      sprite.position.set(this.rand() * width, this.rand() * height);
      this.container.addChild(sprite);
      this.motes.push({
        sprite,
        vx: (this.rand() - 0.5) * 6,
        vy: isBubble ? BUBBLE_SPEED * (0.5 + this.rand()) : SNOW_SPEED * (0.4 + this.rand()),
        wobble: this.rand() * Math.PI * 2,
      });
    }
  }

  update(dt: number, width: number, height: number): void {
    this.time += dt;
    for (const mote of this.motes) {
      const s = mote.sprite;
      s.x += (mote.vx + Math.sin(this.time + mote.wobble) * 4) * dt;
      s.y += mote.vy * dt;
      if (s.y > height + 8) s.y = -8;
      if (s.y < -8) s.y = height + 8;
      if (s.x < -8) s.x = width + 8;
      if (s.x > width + 8) s.x = -8;
    }
  }
}
