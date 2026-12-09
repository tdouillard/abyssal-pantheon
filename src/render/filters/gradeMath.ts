// Pure colour-grade maths; the GLSL in gradeFilter.ts evaluates the same formula per pixel.
import { GRADE } from '../../config/postfx';
import type { WorldGrade } from '../../core/content/world';
import { hexToRgb } from '../../utils/color';

const CHANNEL_MAX = 255;

export type Vec3 = readonly [number, number, number];

/** What the shader needs: tints in 0..1 and one gamma exponent per channel. */
export interface GradeUniforms {
  readonly lift: Vec3;
  readonly gain: Vec3;
  readonly gammaExp: Vec3;
}

function unit(hex: string): Vec3 {
  const [r, g, b] = hexToRgb(hex);
  return [r / CHANNEL_MAX, g / CHANNEL_MAX, b / CHANNEL_MAX];
}

/** A gamma token above neutral brightens that channel's mids (exponent below 1), below neutral darkens it. */
export function gammaExponent(token: number): number {
  return 1 + (GRADE.neutral - token) * GRADE.gammaRange;
}

export function gradeUniforms(grade: WorldGrade): GradeUniforms {
  const gamma = unit(grade.gamma);
  return { lift: unit(grade.lift), gain: unit(grade.gain), gammaExp: [gammaExponent(gamma[0]), gammaExponent(gamma[1]), gammaExponent(gamma[2])] };
}

export function luma(rgb: Vec3): number {
  const [wr, wg, wb] = GRADE.lumaWeights;
  return rgb[0] * wr + rgb[1] * wg + rgb[2] * wb;
}

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

/** CPU reference for one pixel (components in 0..1): gamma, then lift in shadows, then gain in highlights. */
export function gradePixel(rgb: Vec3, u: GradeUniforms): Vec3 {
  const l = luma(rgb);
  const shadow = (1 - l) * (1 - l) * GRADE.liftStrength;
  const light = l * l * GRADE.gainStrength;
  const channel = (i: 0 | 1 | 2): number => {
    const bent = Math.pow(rgb[i], u.gammaExp[i]) + (u.lift[i] - GRADE.neutral) * shadow;
    return clamp01(bent * (1 + (u.gain[i] - GRADE.neutral) * light));
  };
  return [channel(0), channel(1), channel(2)];
}
