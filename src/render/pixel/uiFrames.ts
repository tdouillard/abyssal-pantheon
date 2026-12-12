// Procedural pixel UI art: 9-slice frames, seamless textures, rails and cost gems, one source pixel per native pixel.
import { hexToRgb, mixHex } from '../../utils/color';
import { hash } from './hash';

export interface PixelImage {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;
}

export type Rgba = readonly [number, number, number, number];
export type UiImageId =
  | 'frame-brass'
  | 'frame-brass-hot'
  | 'frame-brass-press'
  | 'frame-teal'
  | 'frame-coral'
  | 'frame-plate'
  | 'frame-plate-lit'
  | 'frame-socket'
  | 'frame-parchment'
  | 'tex-parchment'
  | 'tex-wood'
  | 'tex-ink'
  | 'rail'
  | 'gauge-seg'
  | 'gem-1'
  | 'gem-2'
  | 'gem-3'
  | 'gem-4'
  | 'gem-5';

/** Side of every 9-slice frame, in source pixels. */
export const FRAME_SIZE = 12;
/** Corner and border width of a frame, in source pixels (CSS border-image slice). Two keeps small buttons fitting the dock. */
export const FRAME_SLICE = 2;

const OPAQUE = 255;
const CLEAR: Rgba = [0, 0, 0, 0];
const BLACK = '#000000';
const WHITE = '#ffffff';
const PARCHMENT_TEAR = 0.18;
const FIBRE_SHARE = 0.1;
const STAIN_SHARE = 0.05;
const PARCHMENT_BLOCKS = 4;
const PARCHMENT_BLOCK_PX = 4;
const WOOD_W = 32;
const WOOD_H = 8;
const WOOD_WAVES = 2;
const WOOD_SPECK = 0.08;
const INK_SPECK = 0.06;
const TEX_INK_SIZE = 8;
const RAIL_W = 16;
const RAIL_H = 3;
const RAIL_RIVET_X = [3, 12] as const;
const GAUGE_W = 6;
const GAUGE_GAP_X = 5;
const GEM_SIZE = 7;
const GEM_CENTRE = 3;
const GEM_RADIUS = 3.3;
const GEM_ENGRAVE = 2.5;
const GEM_LIGHT_SUM = 4;
const GEM_DARK_SUM = 8;
const GEM_SHINE = 2;
/** Rivets sit one pixel in from each corner of the frame. */
const RIVET_INSET = 1;
const GAUGE_GAP_ALPHA = 170;

/** Five-tone ramp derived from one base colour: outline, dark, mid, light, shine. */
interface Ramp {
  readonly outline: Rgba;
  readonly dark: Rgba;
  readonly mid: Rgba;
  readonly light: Rgba;
  readonly shine: Rgba;
}

/** Colour mirrors of the design tokens (--ui-brass, --cost-N, ...); keep them in step with src/styles/tokens.css. */
const PALETTE = {
  brass: '#b8893a',
  brassHot: '#e6b65a',
  brassDim: '#6e5424',
  brassLit: '#d9a647',
  coral: '#d9614e',
  teal: '#1f8a7c',
  socket: '#2a3a44',
  wood: '#4e3418',
  woodHi: '#6f4c24',
  woodDark: '#2c1c0c',
  woodSeam: '#1a1008',
  parchment: '#dcc795',
  parchmentLight: '#efe2c1',
  parchmentFibre: '#b9a070',
  parchmentStain: '#c8ae79',
  parchmentEdge: '#6b4f2a',
  parchmentBand: '#a8844e',
  ink: '#0d1418',
  inkHi: '#22303a',
  cost: ['#9aa5ad', '#6fd08c', '#4fa3ff', '#c13cff', '#f2cc6b'],
} as const;

function rgba(hex: string): Rgba {
  const [r, g, b] = hexToRgb(hex);
  return [r, g, b, OPAQUE];
}

function ramp(base: string): Ramp {
  return {
    outline: rgba(mixHex(base, BLACK, 0.7)),
    dark: rgba(mixHex(base, BLACK, 0.35)),
    mid: rgba(base),
    light: rgba(mixHex(base, WHITE, 0.35)),
    shine: rgba(mixHex(base, WHITE, 0.7)),
  };
}

/** Builds an image pixel by pixel from a pure colour function. */
export function paint(width: number, height: number, at: (x: number, y: number) => Rgba): PixelImage {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) data.set(at(x, y), (y * width + x) * 4);
  return { width, height, data };
}

/** Distance of a frame pixel from the outer edge (0 on the outline). */
function depth(x: number, y: number): number {
  return Math.min(x, y, FRAME_SIZE - 1 - x, FRAME_SIZE - 1 - y);
}

function isCornerRivet(x: number, y: number): boolean {
  const near = (v: number): boolean => v === RIVET_INSET || v === FRAME_SIZE - 1 - RIVET_INSET;
  return near(x) && near(y);
}

/** Bevelled frame: dark outline, then a lit top-left and shaded bottom-right edge. Inset flips the light so sockets sink in. */
function bevelFrame(r: Ramp, inset: boolean, rivets: boolean): PixelImage {
  return paint(FRAME_SIZE, FRAME_SIZE, (x, y) => {
    const d = depth(x, y);
    if (d >= FRAME_SLICE) return CLEAR;
    if (d === 0) return r.outline;
    if (rivets && isCornerRivet(x, y)) return r.shine;
    return (x + y < FRAME_SIZE - 1) !== inset ? r.light : r.dark;
  });
}

/** Torn parchment rim: a ragged outer edge over a lighter band, so the page reads worn rather than cut. */
function parchmentFrame(): PixelImage {
  const edge = rgba(PALETTE.parchmentEdge);
  const band = rgba(PALETTE.parchmentBand);
  return paint(FRAME_SIZE, FRAME_SIZE, (x, y) => {
    const d = depth(x, y);
    if (d >= FRAME_SLICE) return CLEAR;
    if (d === 0) return hash(x, y) < PARCHMENT_TEAR ? CLEAR : edge;
    return band;
  });
}

function parchmentTexel(x: number, y: number): Rgba {
  const block = hash((x >> 2) % PARCHMENT_BLOCKS, (y >> 2) % PARCHMENT_BLOCKS);
  if (block < STAIN_SHARE * PARCHMENT_BLOCKS) return rgba(PALETTE.parchmentStain);
  return hash(x, y) < FIBRE_SHARE ? rgba(PALETTE.parchmentFibre) : rgba(PALETTE.parchment);
}

function woodTexel(x: number, y: number): Rgba {
  if (y === 0 || y === WOOD_H - 1) return rgba(PALETTE.woodSeam);
  const grain = Math.sin((x / WOOD_W) * 2 * Math.PI * WOOD_WAVES + y * 0.9 + hash(y, 3) * 6);
  if (hash(x, y) < WOOD_SPECK) return rgba(PALETTE.woodHi);
  if (grain > 0.4) return rgba(PALETTE.woodHi);
  return grain < -0.6 ? rgba(PALETTE.woodDark) : rgba(PALETTE.wood);
}

function inkTexel(x: number, y: number): Rgba {
  return hash(x, y) < INK_SPECK ? rgba(PALETTE.inkHi) : rgba(PALETTE.ink);
}

const RAIL_RAMP = ramp(PALETTE.brass);

function railTexel(x: number, y: number): Rgba {
  if (y === 0) return RAIL_RAMP.light;
  if (y === RAIL_H - 1) return RAIL_RAMP.outline;
  return RAIL_RIVET_X.some((rx) => rx === x) ? RAIL_RAMP.shine : RAIL_RAMP.mid;
}

function gaugeTexel(x: number): Rgba {
  return x === GAUGE_GAP_X ? [0, 0, 0, GAUGE_GAP_ALPHA] : CLEAR;
}

function gemTexel(r: Ramp, x: number, y: number): Rgba {
  const dist = Math.hypot(x - GEM_CENTRE, y - GEM_CENTRE);
  if (dist > GEM_RADIUS) return CLEAR;
  if (dist > GEM_ENGRAVE) return r.outline;
  if (x === GEM_SHINE && y === GEM_SHINE) return r.shine;
  if (x + y < GEM_LIGHT_SUM) return r.light;
  return x + y > GEM_DARK_SUM ? r.dark : r.mid;
}

/** Every generated UI image, keyed by the CSS custom property suffix (--img-<id>). */
export function uiImages(): Readonly<Record<UiImageId, PixelImage>> {
  const cost = (n: number): PixelImage => {
    const r = ramp(PALETTE.cost[n - 1] ?? PALETTE.brass);
    return paint(GEM_SIZE, GEM_SIZE, (x, y) => gemTexel(r, x, y));
  };
  return {
    'frame-brass': bevelFrame(ramp(PALETTE.brass), false, true),
    'frame-brass-hot': bevelFrame(ramp(PALETTE.brassHot), false, true),
    'frame-brass-press': bevelFrame(ramp(PALETTE.brass), true, false),
    'frame-teal': bevelFrame(ramp(PALETTE.teal), false, true),
    'frame-coral': bevelFrame(ramp(PALETTE.coral), false, true),
    'frame-plate': bevelFrame(ramp(PALETTE.brassDim), false, false),
    'frame-plate-lit': bevelFrame(ramp(PALETTE.brassLit), false, false),
    'frame-socket': bevelFrame(ramp(PALETTE.socket), true, false),
    'frame-parchment': parchmentFrame(),
    'tex-parchment': paint(PARCHMENT_BLOCK_PX * PARCHMENT_BLOCKS, PARCHMENT_BLOCK_PX * PARCHMENT_BLOCKS, parchmentTexel),
    'tex-wood': paint(WOOD_W, WOOD_H, woodTexel),
    'tex-ink': paint(TEX_INK_SIZE, TEX_INK_SIZE, inkTexel),
    rail: paint(RAIL_W, RAIL_H, railTexel),
    'gauge-seg': paint(GAUGE_W, 1, (x) => gaugeTexel(x)),
    'gem-1': cost(1),
    'gem-2': cost(2),
    'gem-3': cost(3),
    'gem-4': cost(4),
    'gem-5': cost(5),
  };
}
