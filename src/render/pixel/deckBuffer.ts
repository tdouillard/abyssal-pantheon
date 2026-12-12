// Native-resolution pixel buffer for the deck scene, and its palette converted once from the DECK hex values.
import { DECK } from '../../config/deck';
import { hexToRgb, type Rgb } from '../../utils/color';
import { makeCanvas } from '../color';
import { rampOf, TONE, toneOf } from './ramp';

const CHANNELS = 4;
const CHANNEL_MAX = 255;
const RGB_CHANNELS = 3;
const ALPHA_CHANNEL = 3;
const OPAQUE = 1;

export interface DeckPalette {
  readonly sea: readonly Rgb[];
  readonly seaGlint: Rgb;
  readonly seaTrough: Rgb;
  readonly foam: Rgb;
  /** Six hue-shifted tones of the plank base, darkest first. */
  readonly plank: readonly Rgb[];
  /** Six tones of the lighter barrel oak, darkest first. */
  readonly barrel: readonly Rgb[];
  readonly seam: Rgb;
  readonly nail: Rgb;
  readonly highlight: Rgb;
  readonly rail: Rgb;
  readonly cap: Rgb;
  readonly baluster: Rgb;
  readonly rope: Rgb;
  readonly crate: Rgb;
  readonly chalk: Rgb;
  readonly rim: Rgb;
  readonly rimLit: Rgb;
  readonly iron: Rgb;
  readonly ironLight: Rgb;
  readonly tin: Rgb;
  readonly cloth: Rgb;
  readonly netColour: Rgb;
  readonly netFloat: Rgb;
  readonly glass: Rgb;
  readonly flame: Rgb;
  readonly gull: Rgb;
  readonly stain: Rgb;
  readonly shadow: Rgb;
}

/** Every tone of a base colour's ramp, darkest first. */
function rampTones(hex: string): Rgb[] {
  const id = rampOf(hex);
  return Array.from({ length: TONE.Specular + 1 }, (_, tone) => toneOf(id, tone));
}

/** Every deck colour as RGB, parsed once. */
export const DECK_PALETTE: DeckPalette = {
  sea: DECK.sea.map(hexToRgb),
  seaGlint: hexToRgb(DECK.seaGlint),
  seaTrough: hexToRgb(DECK.seaTrough),
  foam: hexToRgb(DECK.foam),
  plank: rampTones(DECK.plankBase),
  barrel: rampTones(DECK.barrel.base),
  seam: hexToRgb(DECK.seam),
  nail: hexToRgb(DECK.nail),
  highlight: hexToRgb(DECK.highlight),
  rail: hexToRgb(DECK.rail),
  cap: hexToRgb(DECK.cap),
  baluster: hexToRgb(DECK.baluster),
  rope: hexToRgb(DECK.rope),
  crate: hexToRgb(DECK.crate),
  chalk: hexToRgb(DECK.chalk),
  rim: hexToRgb(DECK.wheel.rim),
  rimLit: hexToRgb(DECK.wheel.rimLit),
  iron: hexToRgb(DECK.iron),
  ironLight: hexToRgb(DECK.ironLight),
  tin: hexToRgb(DECK.tin),
  cloth: hexToRgb(DECK.cloth),
  netColour: hexToRgb(DECK.net.colour),
  netFloat: hexToRgb(DECK.net.float),
  glass: hexToRgb(DECK.lantern.glass),
  flame: hexToRgb(DECK.lantern.flame),
  gull: hexToRgb(DECK.gulls.colour),
  stain: hexToRgb(DECK.stainColour),
  shadow: hexToRgb(DECK.rigging.shadowColour),
};

/** A tone of a ramp by index, clamped to its ends; `fallback` only if the ramp is empty. */
export function rampTone(ramp: readonly Rgb[], index: number, fallback: Rgb): Rgb {
  return ramp[Math.max(0, Math.min(ramp.length - 1, index))] ?? fallback;
}

/** A plank tone by index, clamped to the ramp. */
export function woodTone(palette: DeckPalette, index: number): Rgb {
  return rampTone(palette.plank, index, palette.seam);
}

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

  /** Writes one pixel; alpha below 1 blends over what is already there (used for chalk and shadows). */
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
    data[i + ALPHA_CHANNEL] = CHANNEL_MAX;
  }

  /** Writes one pixel with its own alpha, replacing what is there (transparent overlay layers). */
  stamp(x: number, y: number, rgb: Rgb, alpha: number): void {
    const px = Math.round(x);
    const py = Math.round(y);
    if (px < 0 || py < 0 || px >= this.width || py >= this.height) return;
    const data = this.image.data;
    const i = (py * this.width + px) * CHANNELS;
    data[i] = rgb[0] ?? 0;
    data[i + 1] = rgb[1] ?? 0;
    data[i + 2] = rgb[2] ?? 0;
    data[i + ALPHA_CHANNEL] = Math.round(Math.max(0, Math.min(1, alpha)) * CHANNEL_MAX);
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

  /** Draws a one-pixel line between two points (DDA stepping, so every pixel on the path is set). */
  line(x0: number, y0: number, x1: number, y1: number, rgb: Rgb, alpha = OPAQUE): void {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      this.put(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, rgb, alpha);
    }
  }

  /** Sets every pixel fully transparent (before an overlay repaint). */
  clear(): void {
    this.image.data.fill(0);
  }

  /** Flushes the buffer to a canvas, ready for a nearest-neighbour texture. */
  toCanvas(): HTMLCanvasElement {
    this.ctx.putImageData(this.image, 0, 0);
    return this.canvas;
  }
}
