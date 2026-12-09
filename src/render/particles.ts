// Marine snow and rising bubbles as single pixels drifting over the scene (native resolution).
import { Container, Sprite, type Texture } from 'pixi.js';
import { makeCanvas, paintRng } from './color';
import { pixelTexture } from './pixel/spriteCache';

interface Mote {
  sprite: Sprite;
  x: number;
  y: number;
  vx: number;
  vy: number;
  wobble: number;
}

const BUBBLE_SHARE = 0.15;
const SNOW_SPEED = 5;
const BUBBLE_SPEED = -14;
const WOBBLE = 2;
const MARGIN = 4;

let pixel: Texture | null = null;
function pixelDot(): Texture {
  if (!pixel) {
    const { canvas, ctx } = makeCanvas(1, 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 1, 1);
    pixel = pixelTexture(canvas);
  }
  return pixel;
}

export class Particles {
  readonly container = new Container();
  private motes: Mote[] = [];
  private time = 0;
  private readonly rand = paintRng(7);

  /** Rebuilds the pool for a new count and native screen size. */
  configure(count: number, width: number, height: number, tint: number): void {
    this.motes.forEach((mote) => mote.sprite.destroy());
    this.motes = [];
    for (let i = 0; i < count; i++) {
      const bubble = this.rand() < BUBBLE_SHARE;
      const sprite = new Sprite(pixelDot());
      sprite.scale.set(bubble ? 2 : 1);
      sprite.alpha = 0.25 + this.rand() * 0.45;
      sprite.tint = bubble ? 0xffffff : tint;
      this.container.addChild(sprite);
      this.motes.push({
        sprite,
        x: this.rand() * width,
        y: this.rand() * height,
        vx: (this.rand() - 0.5) * 3,
        vy: bubble ? BUBBLE_SPEED * (0.5 + this.rand()) : SNOW_SPEED * (0.4 + this.rand()),
        wobble: this.rand() * Math.PI * 2,
      });
    }
  }

  update(dt: number, width: number, height: number): void {
    this.time += dt;
    for (const mote of this.motes) {
      mote.x += (mote.vx + Math.sin(this.time + mote.wobble) * WOBBLE) * dt;
      mote.y += mote.vy * dt;
      if (mote.y > height + MARGIN) mote.y = -MARGIN;
      if (mote.y < -MARGIN) mote.y = height + MARGIN;
      if (mote.x < -MARGIN) mote.x = width + MARGIN;
      if (mote.x > width + MARGIN) mote.x = -MARGIN;
      mote.sprite.position.set(Math.round(mote.x), Math.round(mote.y));
    }
  }
}
