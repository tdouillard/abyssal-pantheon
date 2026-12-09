// Depth fog: a few flat translucent bands over the far backdrop, below the board and units.
import { Graphics } from 'pixi.js';
import { toNumber } from '../color';
import { fogBands } from './fogMath';

export class FogLayer {
  readonly graphics = new Graphics();

  /** Redraws the bands for a native size, zone depth and fog colour. */
  paint(width: number, height: number, depth: number, color: string): void {
    const g = this.graphics;
    g.clear();
    for (const band of fogBands(height, depth)) g.rect(0, band.y, width, band.height).fill({ color: toNumber(color), alpha: band.alpha });
  }
}
