// Tuning for render-only game feel: trauma shake, hit-stop and squash. Never read by the sim.
export const FEEL = {
  shake: { traumaPerHit: 0.15, traumaPerBossSlam: 0.6, decayPerSec: 1.5, maxOffsetPx: 3 },
  hitStop: { critMs: 40, bossPartBreakMs: 120 },
  squash: { attackScale: 0.12, durationMs: 90 },
} as const;

/** Trauma stays in 0..1; offset strength is trauma squared. */
export const MAX_TRAUMA = 1;
export const MS_PER_SECOND = 1000;
