// Deck mode: hides the cave layers and shows one ship's deck in their place, with an animated overlay on the sea and deck.
import { Container, Sprite } from 'pixi.js';
import { AssetFolder, assetKey, deckAssetId, PAINTED_FILES } from '../assets/manifest';
import { type BoardLayout } from './layout';
import { deckScene } from './pixel/deckAnchors';
import { DeckLife } from './pixel/deckLife';
import { paintDeck } from './pixel/deckTiles';
import { type TextureStore } from './textures';

/** Owns the deck sprite, its animated overlay, and the on/off state. Cave layers use `renderable`, so their own visibility rules stay intact. */
export class DeckMode {
  /** The deck picture plus its overlay; add this to the scene (Pixi v8 sprites must not hold children). */
  readonly root = new Container();
  private readonly sprite = new Sprite();
  private readonly life = new DeckLife();
  private on = false;

  constructor(private readonly cave: readonly Container[]) {
    this.root.addChild(this.sprite, this.life.sprite);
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
    this.life.configure(width, height, deckScene(layout, width, height));
    this.life.setEnabled(!PAINTED_FILES.includes(key));
  }

  private sync(): void {
    for (const layer of this.cave) layer.renderable = !this.on;
    this.root.renderable = this.on;
  }
}
