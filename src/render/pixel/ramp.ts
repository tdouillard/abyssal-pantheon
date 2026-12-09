// Hue-shifted colour ramps: 5 shading tones plus a specular tone, cached per base colour.
import { hexToRgb, type Rgb } from '../../utils/color';

/** Tone indices: 0 darkest .. 4 lightest, 5 specular highlight. */
export const TONE = { Darkest: 0, Base: 2, Lightest: 4, Specular: 5 } as const;
export const SHADE_TONES = 5;

/** Tone offsets from the base colour, in ramp steps. */
const STEPS = [-2, -1, 0, 1, 2, 3.4];
const SHADOW_HUE = 235;
const LIGHT_HUE = 55;
const SHADOW_HUE_STEP = 13;
const LIGHT_HUE_STEP = 10;
const SHADOW_SAT = 0.04;
const LIGHT_SAT = 0.1;
const SHADOW_LUM = 0.105;
const LIGHT_LUM = 0.095;
const MIN_LUM = 0.03;
const MAX_LUM = 0.96;
const HUE_TURN = 360;
const HALF_TURN = 180;
const SEXTANT = 60;
const CHANNEL = 255;

type Hsl = [number, number, number];

function toHsl([r, g, b]: Rgb): Hsl {
  const R = r / CHANNEL;
  const G = g / CHANNEL;
  const B = b / CHANNEL;
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const sector = max === R ? (G - B) / d + (G < B ? 6 : 0) : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return [sector * SEXTANT, s, l];
}

function fromHsl(h: number, s: number, l: number): Rgb {
  const hue = (((h % HUE_TURN) + HUE_TURN) % HUE_TURN) / HUE_TURN;
  const channel = (n: number): number => {
    const k = (n + hue * 12) % 12;
    const a = s * Math.min(l, 1 - l);
    return CHANNEL * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return [channel(0), channel(8), channel(4)];
}

/** Rotates a hue toward a target by at most `amount` degrees along the short way. */
function toward(h: number, target: number, amount: number): number {
  const delta = ((target - h + HUE_TURN + HALF_TURN) % HUE_TURN) - HALF_TURN;
  return h + Math.sign(delta) * Math.min(Math.abs(delta), amount);
}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

function buildRamp(hex: string): Rgb[] {
  const [h, s, l] = toHsl(hexToRgb(hex));
  return STEPS.map((t) => {
    const dark = t < 0;
    const hue = dark ? toward(h, SHADOW_HUE, -t * SHADOW_HUE_STEP) : toward(h, LIGHT_HUE, t * LIGHT_HUE_STEP);
    const sat = clamp(s * (dark ? 1 - t * SHADOW_SAT : 1 - t * LIGHT_SAT), 0, 1);
    const lum = clamp(l + t * (dark ? SHADOW_LUM : LIGHT_LUM), MIN_LUM, MAX_LUM);
    return fromHsl(hue, sat, lum);
  });
}

const ramps: Rgb[][] = [];
/** Used only if an unknown ramp id slips through: loud magenta so it is spotted in review. */
const FALLBACK: Rgb[] = [[255, 0, 255]];
const ids = new Map<string, number>();

/** Id of the ramp for a base colour (built once). */
export function rampOf(hex: string): number {
  const key = hex.toLowerCase();
  let id = ids.get(key);
  if (id === undefined) {
    id = ramps.push(buildRamp(key)) - 1;
    ids.set(key, id);
  }
  return id;
}

/** One tone of a ramp. */
export function toneOf(rampId: number, tone: number): Rgb {
  const ramp = ramps[rampId] ?? FALLBACK;
  return ramp[clamp(Math.round(tone), 0, ramp.length - 1)] as Rgb;
}
