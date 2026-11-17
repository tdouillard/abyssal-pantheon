// Slice shapes for the painted-stack sprites (style B). Each body shape returns the flat ellipses of one slice.
import { BodyShape, Gear, type UnitLook } from '../../core/content/unit';
import { mix } from '../color';

/** [x, y, rx, ry, colour, emissive] in model units. Front of the model is +y. */
export type Slice = [number, number, number, number, string, boolean];

/** Proportions of style B, in model units. */
export const MODEL = { bodyH: 30, headR: 4.2, width: 34 } as const;

export interface Palette {
  skin: string;
  armor: string;
  leg: string;
  boot: string;
  trim: string;
  hair: string;
  eye: string;
}

const SKINS = ['#C98B6B', '#B9C7C2', '#D9A98A', '#5E8C7A', '#9AB4C8'] as const;
const STEEL = '#D8E4EE';
const WOOD = '#6B4A2B';
const EYE_DARK = '#1a1a1a';

export function paletteFor(look: UnitLook, seed: number, enemy: boolean): Palette {
  return {
    skin: SKINS[seed % SKINS.length] ?? SKINS[0],
    armor: look.primary,
    leg: mix(look.secondary, '#000000', 0.25),
    boot: mix(look.secondary, '#000000', 0.65),
    trim: look.trim,
    hair: mix(look.secondary, '#000000', 0.45),
    eye: enemy ? look.trim : EYE_DARK,
  };
}

type Push = (x: number, y: number, rx: number, ry: number, col: string, em?: boolean) => void;

function humanoid(t: number, C: Palette, robed: boolean, E: Push): void {
  if (t > 1) return;
  if (robed && t < 0.55) E(0, 0, 0.2 - 0.13 * t, 0.18 - 0.13 * t, C.leg);
  else if (t < 0.06) {
    E(-0.08, 0.03, 0.05, 0.09, C.boot);
    E(0.08, 0.03, 0.05, 0.09, C.boot);
  } else if (t < 0.5) {
    const r = 0.045 + 0.07 * t;
    const col = t < 0.2 ? C.boot : C.leg;
    E(-0.075, 0, r, r, col);
    E(0.075, 0, r, r, col);
  } else if (t < 0.58) E(0, 0, 0.14, 0.09, C.leg);
  else if (t < 0.92) {
    const k = (t - 0.58) / 0.34;
    E(0, 0, 0.12 + 0.065 * k, 0.085 + 0.02 * k, C.armor);
  } else E(0, 0, 0.05, 0.05, C.skin);
  if (t > 0.44 && t < 0.9) {
    const r = t > 0.8 ? 0.07 : 0.042;
    const col = t < 0.5 ? C.skin : t > 0.8 ? C.trim : C.armor;
    E(-0.225, 0, r, r, col);
    E(0.225, 0, r, r, col);
  }
}

function beast(t: number, C: Palette, E: Push): void {
  if (t < 0.35) [-0.12, 0.12].forEach((x) => [-0.14, 0.14].forEach((y) => E(x, y, 0.045, 0.045, t < 0.08 ? C.boot : C.leg)));
  else if (t < 0.75) {
    const k = Math.sin(((t - 0.35) / 0.4) * Math.PI);
    E(0, 0, 0.17 * k + 0.05, 0.27 * k + 0.06, C.armor);
    if (t > 0.6) E(0, -0.05, 0.08 * k, 0.14 * k, C.trim);
  }
  if (t > 0.45 && t < 0.85) {
    const d = (t - 0.65) / 0.2;
    const r = 0.11 * Math.sqrt(Math.max(0, 1 - d * d));
    E(0, 0.3, r, r, C.armor);
    if (Math.abs(d) < 0.25) [-1, 1].forEach((s) => E(s * 0.06, 0.38, 0.025, 0.025, C.eye, true));
  }
  if (t > 0.4 && t < 0.6) E(0, -0.34, 0.03, 0.08, C.trim);
}

function serpent(t: number, C: Palette, E: Push): void {
  if (t > 1.25) return;
  const sway = Math.sin(t * Math.PI * 2.2) * 0.14;
  const r = 0.11 - 0.04 * Math.min(1, t);
  E(sway, Math.cos(t * Math.PI * 2.2) * 0.06, r, r, t > 0.15 && t < 0.9 && Math.floor(t * 12) % 3 === 0 ? C.trim : C.armor);
  if (t > 1.05) {
    const d = (t - 1.13) / 0.08;
    const head = 0.1 * Math.sqrt(Math.max(0, 1 - d * d));
    E(sway, 0.12, head, head * 1.3, C.armor);
    if (Math.abs(d) < 0.3) [-1, 1].forEach((s) => E(sway + s * 0.05, 0.24, 0.022, 0.022, C.eye, true));
  }
}

function construct(t: number, C: Palette, E: Push): void {
  if (t > 1.1) return;
  if (t < 0.4) [-0.1, 0.1].forEach((x) => E(x, 0, 0.08, 0.08, t < 0.1 ? C.boot : C.leg));
  else if (t < 0.95) E(0, 0, 0.24, 0.16, t > 0.6 && t < 0.7 ? C.trim : C.armor);
  else E(0, 0, 0.12, 0.1, C.leg);
  if (t > 0.62 && t < 0.72) E(0, 0.17, 0.05, 0.03, C.trim, true);
  if (t > 0.5 && t < 0.9) [-0.3, 0.3].forEach((x) => E(x, 0, 0.07, 0.07, C.leg));
}

function blob(t: number, C: Palette, E: Push): void {
  if (t < 0.45) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + t * 3;
      E(Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0.018, 0.018, C.trim, t < 0.1);
    }
  } else if (t < 0.95) {
    const k = Math.sqrt(Math.max(0, 1 - ((t - 0.45) / 0.5) ** 2));
    E(0, 0, 0.22 * k + 0.02, 0.2 * k + 0.02, k > 0.6 ? C.armor : C.leg);
    if (t > 0.6 && t < 0.66) [-1, 1].forEach((s) => E(s * 0.07, 0.17, 0.025, 0.025, C.eye, true));
  }
}

function gear(t: number, kind: Gear, C: Palette, E: Push): void {
  if (kind === Gear.Shield && t > 0.32 && t < 0.86) E(-0.2, 0.15, 0.13, 0.024, C.trim);
  if (kind === Gear.Sword) {
    if (t > 0.5 && t < 1.3) E(0.25, 0.1, 0.014, 0.035, STEEL);
    if (t > 0.56 && t < 0.61) E(0.25, 0.1, 0.07, 0.025, C.trim);
  }
  if (kind === Gear.Staff || kind === Gear.Lantern) {
    if (t < 1.3) E(0.26, 0.08, 0.016, 0.016, WOOD);
    const d = (t - 1.4) / 0.1;
    if (d > -1 && d < 1) {
      const r = 0.06 * Math.sqrt(1 - d * d);
      E(0.26, 0.08, r, r, C.trim, true);
    }
  }
  if (kind === Gear.Trident) {
    if (t < 1.25) E(0.26, 0.08, 0.014, 0.014, '#4A5E58');
    else if (t < 1.3) E(0.26, 0.08, 0.085, 0.016, '#4A5E58');
    else if (t < 1.5) [-0.07, 0, 0.07].forEach((d) => E(0.26 + d, 0.08, 0.014, 0.014, C.trim, true));
  }
  if (kind === Gear.Bow && t > 0.45 && t < 1.15) {
    const bend = Math.sin(((t - 0.45) / 0.7) * Math.PI) * 0.08;
    E(0.24, 0.12 + bend, 0.014, 0.014, WOOD);
  }
}

function head(h: number, C: Palette, E: (s: Slice) => void, crest: boolean): void {
  const HR = MODEL.headR;
  const d = h - (MODEL.bodyH + HR * 0.85);
  if (Math.abs(d) < HR) {
    const r = Math.sqrt(HR * HR - d * d);
    E([0, 0, r, r, C.skin, false]);
    if (d > HR * 0.3) E([0, 0, r * 1.06, r * 1.06, C.hair, false]);
    else if (d > -HR * 0.5) E([0, -r * 0.3, r * 1.04, r * 0.85, C.hair, false]);
    if (Math.abs(d + HR * 0.05) < HR * 0.17) [-1, 1].forEach((s) => E([s * r * 0.38, r * 0.86, r * 0.16, r * 0.16, C.eye, C.eye !== EYE_DARK]));
  }
  if (crest && d > HR * 0.5 && d < HR * 1.7) E([0, -HR * 0.1, HR * 0.12, HR * 0.7, C.trim, false]);
}

/** Flat shapes of one slice at model height h. */
export function sliceAt(look: UnitLook, C: Palette, h: number): Slice[] {
  const out: Slice[] = [];
  const S = MODEL.width;
  const t = h / MODEL.bodyH;
  const push: Push = (x, y, rx, ry, col, em = false) => out.push([x * S, y * S, rx * S, ry * S, col, em]);
  const humanLike = look.shape === BodyShape.Humanoid || look.shape === BodyShape.Robed;
  if (humanLike) humanoid(t, C, look.shape === BodyShape.Robed, push);
  if (look.shape === BodyShape.Beast) beast(t, C, push);
  if (look.shape === BodyShape.Serpent) serpent(t, C, push);
  if (look.shape === BodyShape.Construct) construct(t, C, push);
  if (look.shape === BodyShape.Blob) blob(t, C, push);
  gear(t, look.gear, C, push);
  if (humanLike) head(h, C, (s) => out.push(s), look.gear === Gear.Shield || look.gear === Gear.Sword);
  return out;
}

/** Height of each body shape, as a fraction of the body height. */
const SHAPE_TOP: Record<BodyShape, number> = {
  [BodyShape.Humanoid]: 1.38,
  [BodyShape.Robed]: 1.38,
  [BodyShape.Beast]: 0.9,
  [BodyShape.Serpent]: 1.3,
  [BodyShape.Construct]: 1.12,
  [BodyShape.Blob]: 1,
};
const TALL_GEAR_TOP = 1.55;

/** Model height a shape needs (heads, staffs and tridents poke above the body). */
export function modelTop(look: UnitLook): number {
  const tall = look.gear === Gear.Staff || look.gear === Gear.Trident || look.gear === Gear.Lantern;
  return MODEL.bodyH * Math.max(SHAPE_TOP[look.shape], tall ? TALL_GEAR_TOP : 0);
}
