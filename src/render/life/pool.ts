// Recycles sprites between world rebuilds, so changing the world allocates nothing per frame.
import { type Container, Sprite, type Texture } from 'pixi.js';

export class SpritePool {
  private readonly free: Sprite[] = [];
  private readonly active: Sprite[] = [];

  constructor(private readonly container: Container) {}

  /** A visible sprite showing a texture, reused from the pool when one is free. */
  take(texture: Texture, tint: number, additive = false): Sprite {
    const sprite = this.free.pop() ?? this.create();
    sprite.texture = texture;
    sprite.tint = tint;
    sprite.alpha = 1;
    sprite.anchor.set(0);
    sprite.scale.set(1);
    sprite.position.set(0, 0);
    sprite.blendMode = additive ? 'add' : 'normal';
    sprite.renderable = true;
    this.active.push(sprite);
    return sprite;
  }

  /** Hides every active sprite and returns it to the pool. */
  clear(): void {
    for (const sprite of this.active) {
      sprite.renderable = false;
      this.free.push(sprite);
    }
    this.active.length = 0;
  }

  private create(): Sprite {
    const sprite = new Sprite();
    this.container.addChild(sprite);
    return sprite;
  }
}
