// The emissive pass: glowing marks are drawn into a small target, which the bloom filter blurs and steps.
import { Container, Graphics, RenderTexture, type Filter, type Renderer } from 'pixi.js';
import { BLOOM } from '../../config/postfx';
import { bloomSize } from './bloomMath';
import { createBloomFilter } from './bloomFilter';

const CLEAR: [number, number, number, number] = [0, 0, 0, 0];

export class EmissiveBloom {
  /** Unit glow marks; the scene mirrors the units layer's offset and visibility onto it. */
  readonly units = new Container();
  /** Lamps and glints, in root coordinates. */
  readonly lamps = new Graphics();
  private readonly marks = new Container();
  private target: RenderTexture;
  private filterNow: Filter;

  constructor(width: number, height: number) {
    this.marks.addChild(this.lamps, this.units);
    this.marks.scale.set(1 / BLOOM.downscale);
    this.target = this.makeTarget(width, height);
    this.filterNow = createBloomFilter(this.target.source);
  }

  get filter(): Filter {
    return this.filterNow;
  }

  private makeTarget(width: number, height: number): RenderTexture {
    const size = bloomSize(width, height);
    return RenderTexture.create({ width: size.width, height: size.height, scaleMode: 'nearest' });
  }

  /** Rebuilds the small target (and its filter) for a new native size. */
  resize(width: number, height: number): void {
    const old = this.target;
    this.target = this.makeTarget(width, height);
    this.filterNow = createBloomFilter(this.target.source);
    // The old filter is not destroyed: its GL program is shared (cached) with the new one.
    old.destroy(true);
  }

  render(renderer: Renderer): void {
    renderer.render({ container: this.marks, target: this.target, clear: true, clearColor: CLEAR });
  }
}
