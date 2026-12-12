// Tuning for the painted backdrop: design-space geometry (640 x 360), light, fog and effect strengths.
export const DESIGN = { width: 640, height: 360 } as const;
/** Waterline and floor top in design space. */
export const GROUND = 196;
/** The one bright focal light, above the board. */
export const LIGHT = { x: 330, y: 24, radius: 190 } as const;
/** Calm rectangle behind the board: detail stays outside it. */
export const CLEAR = { x0: 130, x1: 510, y0: 60, y1: 330 } as const;
/** Width of each flank column where landmarks and floor detail live (mirrored on the right). */
export const FLANK_WIDTH = 130;
/** Atmospheric perspective: share of each depth band washed toward the fog colour. */
export const FOG = { far: 0.6, ridge: 0.45, flank: 0.12 } as const;
/** God rays: count, beam half-width at the light (design px), widening per px of depth, and brightness. */
export const RAYS = { count: 3, width: 22, widthGrowth: 0.45, gain: 0.16 } as const;
/** Rim light thickness on silhouettes facing the focal light (design px). */
export const RIM_PX = 1.5;
/** Vignette: radius (share of the half diagonal) where darkening starts, and darkest alpha. */
export const VIGNETTE = { inner: 0.6, outer: 0.55 } as const;
/** Dither strength for the near layer: stronger than the far layer so thin silhouette edges do not turn into flat 2x2 blocks. */
export const NEAR_DITHER = 40;
/** Water glints placed on the flanks, animated by the scene. */
export const GLINTS = 90;
/** Caustic net over shallow water: wave rows, columns and line alpha. */
export const CAUSTIC = { rows: 7, cols: 14, alpha: 0.3 } as const;
