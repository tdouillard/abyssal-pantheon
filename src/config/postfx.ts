// Post-processing tuning: which effects each Visual Quality level runs, and the numbers behind them.
import { Quality, type Settings } from './settings';

export const PostFxEffect = { Grade: 'grade', Ring: 'ring', Rim: 'rim', Fog: 'fog', Bloom: 'bloom', Dissolve: 'dissolve' } as const;
export type PostFxEffect = (typeof PostFxEffect)[keyof typeof PostFxEffect];

const LOW: readonly PostFxEffect[] = [PostFxEffect.Grade, PostFxEffect.Ring];
const MEDIUM: readonly PostFxEffect[] = [...LOW, PostFxEffect.Rim, PostFxEffect.Fog];

/** Each level adds to the one below it (approved in mockups/postfx). */
export const QUALITY_EFFECTS: Record<Quality, readonly PostFxEffect[]> = {
  [Quality.Low]: LOW,
  [Quality.Medium]: MEDIUM,
  [Quality.High]: [...MEDIUM, PostFxEffect.Bloom, PostFxEffect.Dissolve],
};

/** Effects that need the full-screen post toggle, and the one that needs the particles toggle. */
const NEEDS_POSTFX: readonly PostFxEffect[] = [PostFxEffect.Grade, PostFxEffect.Fog, PostFxEffect.Bloom];
const NEEDS_PARTICLES: readonly PostFxEffect[] = [PostFxEffect.Dissolve];

/** Effects that run for a quality level once the per-effect toggles are applied. */
export function resolveEffects(settings: Pick<Settings, 'quality' | 'postfx' | 'particles'>): ReadonlySet<PostFxEffect> {
  return new Set(
    QUALITY_EFFECTS[settings.quality].filter(
      (effect) => (settings.postfx || !NEEDS_POSTFX.includes(effect)) && (settings.particles || !NEEDS_PARTICLES.includes(effect)),
    ),
  );
}

/** Grade: lift tints shadows, gain highlights, gamma bends mids; all weights are in the unit range. */
export const GRADE = {
  /** Neutral tint value: a token at this level changes nothing. */
  neutral: 0.5,
  lumaWeights: [0.3, 0.59, 0.11],
  liftStrength: 0.28,
  gainStrength: 0.6,
  gammaRange: 0.9,
} as const;

/** Vignette stepped into flat bands so it reads as pixel art. */
export const VIGNETTE = { strength: 0.45, bands: 4, innerRadius: 0.38, outerRadius: 0.85, centerY: 0.46 } as const;

/**
 * Bloom: emissive marks are drawn one texel each into a 1/downscale target, blurred with a 3x3 [1 2 1] kernel,
 * boosted (a lone texel blurs to about 1/boost) and stepped into `steps` flat levels above `threshold`.
 */
export const BLOOM = { downscale: 4, threshold: 0.15, steps: 3, strength: 0.55, boost: 4, blurRadius: 1 } as const;

/** Depth fog: flat bands, thickest at the top (far) and thin behind the board. Zone depth scales the maximum. */
export const FOG = { bands: 4, maxAlpha: 0.55, depthFloor: 0.5, nearScale: 0.3, nearShare: 0.15 } as const;

/**
 * Dissolve-to-particles death. The hash is integer maths kept under 2^24, so float32 shaders (even WebGL1, which has no
 * uint) and the CPU agree exactly: a = (x*x_ + y*y_ + seed*seed_) mod m; noise = ((a*a + mix) mod m) / m.
 */
export const DISSOLVE = {
  seconds: 0.9,
  noiseWeight: 0.7,
  heightWeight: 0.3,
  spread: 1.3,
  offset: 0.15,
  /** A thin band of pixels at the cut edge is pushed toward white so the break-up reads. */
  edge: 0.05,
  edgeMix: 0.65,
  hash: { x: 73, y: 151, seed: 31, mix: 17, modulus: 1021 },
  particles: { share: 0.35, max: 90, speed: 20, rise: 10, riseSpread: 30, gravity: 20, life: 1.2 },
} as const;
