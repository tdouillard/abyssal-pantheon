// Pure post-processing logic: the quality matrix, grade, bloom steps, fog bands and dissolve planning.
import { describe, expect, it } from 'vitest';
import { BLOOM, DISSOLVE, FOG, GRADE, PostFxEffect, QUALITY_EFFECTS, resolveEffects } from '../../src/config/postfx';
import { Quality } from '../../src/config/settings';
import { blurWeight, bloomLevel, bloomSize } from '../../src/render/filters/bloomMath';
import { dissolveCut, dissolveNoise, dissolveValue, planDissolveBits, vanishAmount } from '../../src/render/filters/dissolveMath';
import { fogBands } from '../../src/render/filters/fogMath';
import { gammaExponent, gradePixel, gradeUniforms, luma, type Vec3 } from '../../src/render/filters/gradeMath';
import { paintRng } from '../../src/render/color';
import { content } from '../helpers';

const ON = { postfx: true, particles: true };
const NEUTRAL_HEX = '#808080';
const HEX = /^#[0-9a-f]{6}$/i;
const EPS = 0.01;

describe('quality matrix', () => {
  it('runs grade+ring on Low, adds rim+fog on Medium, bloom+dissolve on High', () => {
    expect([...resolveEffects({ ...ON, quality: Quality.Low })].sort()).toEqual([PostFxEffect.Grade, PostFxEffect.Ring].sort());
    expect(resolveEffects({ ...ON, quality: Quality.Medium })).toEqual(new Set([PostFxEffect.Grade, PostFxEffect.Ring, PostFxEffect.Rim, PostFxEffect.Fog]));
    expect(resolveEffects({ ...ON, quality: Quality.High }).size).toBe(Object.values(PostFxEffect).length);
  });

  it('each level contains the one below it', () => {
    expect(QUALITY_EFFECTS[Quality.Low].every((e) => QUALITY_EFFECTS[Quality.Medium].includes(e))).toBe(true);
    expect(QUALITY_EFFECTS[Quality.Medium].every((e) => QUALITY_EFFECTS[Quality.High].includes(e))).toBe(true);
  });

  it('the post toggle removes grade, fog and bloom; the particles toggle removes dissolve', () => {
    const noPost = resolveEffects({ quality: Quality.High, postfx: false, particles: true });
    for (const effect of [PostFxEffect.Grade, PostFxEffect.Fog, PostFxEffect.Bloom]) expect(noPost.has(effect)).toBe(false);
    expect(noPost.has(PostFxEffect.Ring) && noPost.has(PostFxEffect.Rim) && noPost.has(PostFxEffect.Dissolve)).toBe(true);
    expect(resolveEffects({ quality: Quality.High, postfx: true, particles: false }).has(PostFxEffect.Dissolve)).toBe(false);
  });
});

describe('colour grade', () => {
  const neutral = gradeUniforms({ lift: NEUTRAL_HEX, gamma: NEUTRAL_HEX, gain: NEUTRAL_HEX, fog: NEUTRAL_HEX });

  it('leaves a frame unchanged with neutral tokens', () => {
    for (const rgb of [[0, 0, 0], [0.2, 0.5, 0.8], [1, 1, 1]] as Vec3[]) {
      gradePixel(rgb, neutral).forEach((v, i) => expect(Math.abs(v - (rgb[i] ?? 0))).toBeLessThan(EPS));
    }
  });

  it('brightens mids for a gamma token above neutral and darkens for one below', () => {
    expect(gammaExponent(GRADE.neutral)).toBe(1);
    expect(gammaExponent(1)).toBeLessThan(1);
    expect(gammaExponent(0)).toBeGreaterThan(1);
  });

  it('tints shadows with lift far more than highlights', () => {
    const warm = gradeUniforms({ lift: '#ff8080', gamma: NEUTRAL_HEX, gain: NEUTRAL_HEX, fog: NEUTRAL_HEX });
    const dark = gradePixel([0.1, 0.1, 0.1], warm);
    const bright = gradePixel([0.9, 0.9, 0.9], warm);
    expect(dark[0] - dark[2]).toBeGreaterThan(bright[0] - bright[2]);
  });

  it('keeps every output in range and luma ordered for all 20 zone tokens', () => {
    const worlds = content.worlds.all();
    expect(worlds).toHaveLength(20);
    for (const world of worlds) {
      expect(Object.values(world.grade).every((hex) => HEX.test(hex))).toBe(true);
      const u = gradeUniforms(world.grade);
      const dark = gradePixel([0.1, 0.1, 0.1], u);
      const light = gradePixel([0.9, 0.9, 0.9], u);
      expect([...dark, ...light].every((v) => v >= 0 && v <= 1)).toBe(true);
      expect(luma(light)).toBeGreaterThan(luma(dark));
    }
  });
});

describe('bloom', () => {
  it('is dark below the threshold and rises in flat steps to 1', () => {
    expect(bloomLevel(0)).toBe(0);
    expect(bloomLevel(BLOOM.threshold / BLOOM.boost - EPS)).toBe(0);
    expect(bloomLevel(1)).toBe(1);
    const levels = new Set(Array.from({ length: 101 }, (_, i) => bloomLevel(i / 100)));
    expect(levels.size).toBe(BLOOM.steps + 1);
  });

  it('never decreases as brightness grows', () => {
    let last = 0;
    for (let i = 0; i <= 100; i++) {
      const level = bloomLevel(i / 100);
      expect(level).toBeGreaterThanOrEqual(last);
      last = level;
    }
  });

  it('blur weights sum to one and the centre is heaviest', () => {
    const taps = [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => blurWeight(dx, dy)));
    expect(taps.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
    expect(blurWeight(0, 0)).toBe(Math.max(...taps));
  });

  it('a lone emissive texel still lights itself and its direct neighbours', () => {
    expect(bloomLevel(blurWeight(0, 0))).toBeGreaterThan(0);
    expect(bloomLevel(blurWeight(1, 0))).toBeGreaterThan(0);
  });

  it('sizes the small target by rounding up', () => {
    expect(bloomSize(640, 360)).toEqual({ width: 640 / BLOOM.downscale, height: 360 / BLOOM.downscale });
    expect(bloomSize(641, 361).width).toBe(Math.ceil(641 / BLOOM.downscale));
  });
});

describe('depth fog', () => {
  const HEIGHT = 360;

  it('makes the configured bands, covering the height, thinning toward the board', () => {
    const bands = fogBands(HEIGHT, 0.5);
    expect(bands).toHaveLength(FOG.bands);
    expect(bands.reduce((sum, band) => sum + band.height, 0)).toBe(HEIGHT);
    bands.slice(1).forEach((band, i) => expect(band.alpha).toBeLessThanOrEqual((bands[i] as { alpha: number }).alpha));
    expect((bands[FOG.bands - 1] as { alpha: number }).alpha).toBeLessThan((bands[0] as { alpha: number }).alpha / 2);
  });

  it('stays under the maximum and grows with zone depth', () => {
    const shallow = fogBands(HEIGHT, 0);
    const deep = fogBands(HEIGHT, 1);
    expect(Math.max(...deep.map((b) => b.alpha))).toBeCloseTo(FOG.maxAlpha);
    expect((shallow[0] as { alpha: number }).alpha).toBeLessThan((deep[0] as { alpha: number }).alpha);
  });
});

describe('dissolve', () => {
  it('hashes like the shader: the same value when emulated in float32 with GLSL mod', () => {
    const { hash } = DISSOLVE;
    const mod = (v: number, m: number): number => Math.fround(v - m * Math.floor(Math.fround(v / m)));
    for (const [x, y, seed] of [[0, 0, 0], [37, 91, 5], [111, 111, 63], [255, 255, 63]] as const) {
      const a = mod(Math.fround(x * hash.x + y * hash.y + seed * hash.seed), hash.modulus);
      const noise = Math.fround(mod(Math.fround(a * a + hash.mix), hash.modulus) / hash.modulus);
      expect(a * a + hash.mix).toBeLessThan(2 ** 24);
      expect(dissolveNoise(x, y, seed)).toBeCloseTo(noise, 6);
    }
  });

  it('spreads noise across 0..1', () => {
    const values = Array.from({ length: 4096 }, (_, i) => dissolveNoise(i % 64, Math.floor(i / 64), 1));
    expect(Math.min(...values)).toBeLessThan(0.05);
    expect(Math.max(...values)).toBeGreaterThan(0.95);
    expect(values.reduce((a, b) => a + b, 0) / values.length).toBeCloseTo(0.5, 1);
  });

  it('shows the whole sprite at amount 0 and none of it at amount 1', () => {
    const values = Array.from({ length: 112 * 8 }, (_, i) => dissolveValue(dissolveNoise(i % 112, Math.floor(i / 112), 3), (i % 112) / 112));
    expect(values.every((v) => v >= dissolveCut(0))).toBe(true);
    expect(values.every((v) => v < dissolveCut(1))).toBe(true);
  });

  it('vanishAmount is the inverse of the cut', () => {
    expect(dissolveCut(vanishAmount(0.4))).toBeCloseTo(0.4);
  });

  it('sheds a capped, time-ordered set of bits from opaque pixels only', () => {
    const size = 32;
    const rgba = new Uint8ClampedArray(size * size * 4);
    for (let i = 0; i < size * size / 2; i++) rgba.set([200, 100, 50, 255], i * 4);
    const bits = planDissolveBits(rgba, size, 2, paintRng(9));
    expect(bits.length).toBeGreaterThan(0);
    expect(bits.length).toBeLessThanOrEqual(DISSOLVE.particles.max);
    expect(bits.every((bit) => bit.y < size / 2 && bit.delay >= 0 && bit.delay <= 1)).toBe(true);
    bits.slice(1).forEach((bit, i) => expect(bit.delay).toBeGreaterThanOrEqual((bits[i] as { delay: number }).delay));
    expect(planDissolveBits(rgba, size, 2, paintRng(9))).toEqual(bits);
  });

  it('sheds nothing from an empty frame', () => {
    expect(planDissolveBits(new Uint8ClampedArray(16 * 16 * 4), 16, 0, paintRng(1))).toEqual([]);
  });
});
