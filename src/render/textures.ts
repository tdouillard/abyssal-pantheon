// Texture store: serves painted files from the manifest when present, otherwise generated placeholders.
import { Assets, Texture } from 'pixi.js';
import { assetUrl, PAINTED_FILES } from '../assets/manifest';

/** Caches textures by manifest key. Generators run once per key. */
export class TextureStore {
  private readonly cache = new Map<string, Texture>();

  /** Loads every hand-painted file listed in the manifest. Call once at boot. */
  async preload(): Promise<void> {
    await Promise.all(
      PAINTED_FILES.map(async (key) => {
        const texture = await Assets.load<Texture>(assetUrl(key));
        this.cache.set(key, texture);
      }),
    );
  }

  get(key: string, generate: () => HTMLCanvasElement): Texture {
    let texture = this.cache.get(key);
    if (!texture) {
      texture = Texture.from(generate());
      this.cache.set(key, texture);
    }
    return texture;
  }

  /** Drops generated textures whose key starts with a prefix (e.g. when the quality changes). */
  evict(prefix: string): void {
    for (const [key, texture] of this.cache) {
      if (!key.startsWith(prefix) || PAINTED_FILES.includes(key)) continue;
      texture.destroy(true);
      this.cache.delete(key);
    }
  }
}
