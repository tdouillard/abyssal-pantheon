// Animated overlay of the deck: crests, foam, gulls, lantern glow and rigging shadows, repainted at a low frame rate.
import { Sprite, Texture } from 'pixi.js';
import { DECK } from '../../config/deck';
import { type DeckScene } from './deckAnchors';
import { DECK_PALETTE, PixelBuffer } from './deckBuffer';
import { paintGulls, paintLanterns, paintRigShadow } from './deckLifeAir';
import { paintFoam, paintWaves } from './deckLifeSea';

const MS_PER_SECOND = 1000;

/** A transparent native-size sprite that is repainted whenever the animation frame changes (about DECK.life.fps times a second). */
export class DeckLife {
  readonly sprite = new Sprite();
  private buf: PixelBuffer | null = null;
  private scene: DeckScene | null = null;
  private frame = -1;

  constructor() {
    this.sprite.onRender = () => this.update(performance.now());
  }

  /** Sizes the overlay for a native frame and the scene it animates; the next update repaints. */
  configure(width: number, height: number, scene: DeckScene): void {
    if (!this.buf || this.buf.width !== width || this.buf.height !== height) this.resize(width, height);
    this.scene = scene;
    this.frame = -1;
  }

  /** Shows or hides the overlay (a painted deck override hides it, since its own water is not ours). */
  setEnabled(on: boolean): void {
    this.sprite.visible = on;
  }

  /** Repaints when the animation frame for `nowMs` differs from the last one painted. */
  update(nowMs: number): void {
    const buf = this.buf;
    const scene = this.scene;
    if (!buf || !scene) return;
    const frame = Math.floor((nowMs / MS_PER_SECOND) * DECK.life.fps);
    if (frame === this.frame) return;
    this.frame = frame;
    paintLife(buf, scene, frame);
    buf.toCanvas();
    this.sprite.texture.source.update();
  }

  private resize(width: number, height: number): void {
    const buf = new PixelBuffer(width, height);
    const texture = Texture.from(buf.toCanvas());
    texture.source.scaleMode = 'nearest';
    const old = this.sprite.texture;
    this.sprite.texture = texture;
    if (old !== Texture.EMPTY) old.destroy(true);
    this.buf = buf;
  }
}

/** Paints one animation frame of the overlay (sea first, then what floats above it). Exported for the deck export and tests. */
export function paintLife(buf: PixelBuffer, scene: DeckScene, frame: number): void {
  const time = frame / DECK.life.fps;
  buf.clear();
  paintWaves(buf, scene.hull, DECK_PALETTE, time);
  paintFoam(buf, scene.hull, DECK_PALETTE, frame);
  paintRigShadow(buf, scene.hull, scene.anchors, DECK_PALETTE, time);
  paintLanterns(buf, scene.anchors, DECK_PALETTE, time);
  paintGulls(buf, time, DECK_PALETTE);
}
