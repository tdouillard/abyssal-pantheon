// Deck mode: hides the cave layers and shows one painted ship's deck in their place.
import { type Container, Sprite } from 'pixi.js';
import { AssetFolder, assetKey, deckAssetId } from '../assets/manifest';
import { type BoardLayout } from './layout';
import { paintDeck } from './pixel/deckTiles';
import { type TextureStore } from './textures';

/** Owns the deck sprite and the on/off state. Cave layers use `renderable`, so their own visibility rules (fog effect, boss presence) stay intact. */
export class DeckMode {
  readonly sprite = new Sprite();
  private on = false;

  constructor(private readonly cave: readonly Container[]) {
    this.sync();
  }

  /** Whether deck mode is on. */
  get active(): boolean {
    return this.on;
  }

  /** Switches between the cave layers and the deck sprite. No-op when unchanged. */
  set(on: boolean): void {
    if (on === this.on) return;
    this.on = on;
    this.sync();
  }

  /** Paints the deck (when on) for a native size and layout, cached in the texture store under its manifest key. */
  refresh(textures: TextureStore, layout: BoardLayout, width: number, height: number, bossBand: boolean): void {
    if (!this.on) return;
    const key = assetKey(AssetFolder.Backgrounds, deckAssetId(width, height, bossBand));
    this.sprite.texture = textures.get(key, () => paintDeck(layout, width, height));
  }

  private sync(): void {
    for (const layer of this.cave) layer.renderable = !this.on;
    this.sprite.renderable = this.on;
  }
}
