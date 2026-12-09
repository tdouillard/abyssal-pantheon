// Native-resolution pixel buffer for the deck scene, and its palette converted once from the DECK hex values.
import { DECK } from '../../config/deck';
import { hexToRgb, type Rgb } from '../../utils/color';
import { makeCanvas } from '../color';

const CHANNELS = 4;
const CHANNEL_MAX = 255;
const RGB_CHANNELS = 3;
const OPAQUE = 1;

export interface DeckPalette {
  readonly sea: readonly Rgb[];
  readonly seaGlint: Rgb;
  readonly wood: readonly Rgb[];
  readonly seam: Rgb;
  readonly plankSeam: Rgb;
  readonly plankEdge: Rgb;
  readonly nail: Rgb;
  readonly highlight: Rgb;
  readonly rail: Rgb;
  readonly rope: Rgb;
  readonly crate: Rgb;
  readonly chalk: Rgb;
}

/** Every deck colour as RGB, parsed once. */
export const DECK_PALETTE: DeckPalette = {
  sea: DECK.sea.map(hexToRgb),
  seaGlint: hexToRgb(DECK.seaGlint),
  wood: DECK.wood.map(hexToRgb),
  seam: hexToRgb(DECK.seam),
  plankSeam: hexToRgb(DECK.plankSeam),
  plankEdge: hexToRgb(DECK.plankEdge),
  nail: hexToRgb(DECK.nail),
  highlight: hexToRgb(DECK.highlight),
  rail: hexToRgb(DECK.rail),
  rope: hexToRgb(DECK.rope),
  crate: hexToRgb(DECK.crate),
  chalk: hexToRgb(DECK.chalk),
};

/** RGBA pixels at native size. Writes outside the canvas are dropped, so painters can overshoot. */
export class PixelBuffer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly image: ImageData;

  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    const made = makeCanvas(width, height);
    this.canvas = made.canvas;
    this.ctx = made.ctx;
    this.image = this.ctx.createImageData(width, height);
  }

  /** Writes one pixel; alpha below 1 blends over what is already there (used for chalk). */
  put(x: number, y: number, rgb: Rgb, alpha = OPAQUE): void {
    const px = Math.round(x);
    const py = Math.round(y);
    if (px < 0 || py < 0 || px >= this.width || py >= this.height) return;
    const data = this.image.data;
    const i = (py * this.width + px) * CHANNELS;
    for (let c = 0; c < RGB_CHANNELS; c++) {
      const src = rgb[c] ?? 0;
      data[i + c] = alpha >= OPAQUE ? src : (data[i + c] ?? 0) * (OPAQUE - alpha) + src * alpha;
    }
    data[i + RGB_CHANNELS] = CHANNEL_MAX;
  }

  /** Fills a pixel-aligned rectangle. */
  rect(x: number, y: number, w: number, h: number, rgb: Rgb): void {
    for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) this.put(x + dx, y + dy, rgb);
  }

  /** Fills a pixel disc centred on (cx, cy). */
  disc(cx: number, cy: number, radius: number, rgb: Rgb): void {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dy * dy <= radius * radius) this.put(cx + dx, cy + dy, rgb);
      }
    }
  }

  /** Flushes the buffer to a canvas, ready for a nearest-neighbour texture. */
  toCanvas(): HTMLCanvasElement {
    this.ctx.putImageData(this.image, 0, 0);
    return this.canvas;
  }
}
