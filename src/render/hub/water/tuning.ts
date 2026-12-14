// Named tuning for the hub's water: geometry, sway, ripples, depth fades, surface light, creatures and timings.
import { HUB_LINES, HUB_NATIVE, HubMoodId } from '../types';

export const WATER_TOP = HUB_LINES.waterline;
export const WATER_WIDTH = HUB_NATIVE.width;
export const WATER_ROWS = HUB_NATIVE.height - HUB_LINES.waterline;
export const WATER_BOTTOM = HUB_NATIVE.height - 1;

/** Sideways sway of mirrored rows: depth-scaled sine (px at the bottom), storm multiplier, and a shared slow sway. */
export const SWAY = { depthAmp: 3, stormScale: 2, rowFreq: 0.45, timeFreq: 1.4, sharedRowFreq: 0.13, sharedFreq: 0.7 } as const;

/** Ripple breaks: flat surface rows whose stripe pattern drifts slowly; glints are short lighter dashes on them. */
export const RIPPLE = { calmChance: 0.14, stormChance: 0.22, rowStep: 0.37, drift: 0.25, glintChance: 0.975, seed: 5 } as const;

/** Share of the mirror that shows, by depth (0 at the waterline, 1 at the bottom). */
export const REFLECTION_VISIBILITY: ReadonlyArray<readonly [number, number]> = [
  [0, 0.7],
  [0.56, 0.35],
  [1, 0.1],
];

/** Ordered-dither steps of the depth fade (the mix toward the deep colour moves in quarters). */
export const DEPTH_STEPS = 4;

/** Moonlight glitter under the moon: flickering dashes that fade with depth. */
export const MOON = { rows: 75, half: 12, chance: 0.45, flicker: 6, seed: 21, minLen: 2 } as const;

/** Lamp streaks under the warm quay lights: scanned from the row above the waterline. */
export const LAMP = { scanOffset: 12, maxCount: 10, reach: 34, flicker: 5, gap: 0.35, width: 2, seed: 31, darkReach: 4 } as const;
/** Warm-pixel test for the lamp scan. */
export const WARM = { minRed: 190, minGreen: 110, minWarmth: 70 } as const;

/** Lapping foam: light dashes moving along the quay face bottom, in opposite directions on two rows. */
export const FOAM = { count: 6, speedIn: 14, speedOut: -9, spacing: 149, minLen: 5, visible: 0.85 } as const;

/** Storm rain splashes on the upper water. */
export const RAIN = { count: 12, rate: 10, chance: 0.45, rows: 26, seed: 41, visible: 0.9 } as const;

/** The titan's eye: the idle blink cycle, and how the reaction's progress splits into open, hold and close. */
export const TITAN = { idlePeriod: 25, idleSeconds: 1.5, idleOpen: 0.5, openShare: 0.25, pupilTravel: 3, closedBelow: 0.08 } as const;

/** Jellyfish: the rising band, translucency and pulse. */
export const JELLY = { top: WATER_TOP + 12, bottom: WATER_BOTTOM - 6, visible: 0.85, depthFade: 0.3, pulseRate: 2.6, bellHeight: 4, tentacle: 7, sway: 2.4 } as const;

/** Anglerfish lure: blink period and the bright share of it. */
export const ANGLER = { period: 4, onSeconds: 0.6 } as const;

/** Fish school: crossing period, crossing span, size and visibility. */
export const SCHOOL = { period: 17, span: 9, count: 10, margin: 20, gap: 6, y: 286, visible: 0.5, seed: 51, wiggle: 5 } as const;

/** Rising bubbles: cycles per second and visibility that grows toward the surface. */
export const BUBBLE = { rate: 0.08, visibleLow: 0.35, visibleGain: 0.35 } as const;

/** Plankton specks per mood; they twinkle on the ripple lines. */
export const PLANKTON: Readonly<Record<HubMoodId, number>> = {
  [HubMoodId.Dusk]: 12,
  [HubMoodId.Abyss]: 80,
  [HubMoodId.Storm]: 14,
};
export const PLANKTON_SEED = 61;

/** Message bottle: bob height and rates, in px and radians per second. */
export const BOTTLE = { top: 225, bob: 1, bobRate: 1.7, tiltRate: 1.1 } as const;
