// Cabin pacing: how long a speech bubble stays up after its line is typed, and the art loop's time step. Hub art limits: beacons and relic niches.
export const CABIN_TALK = { holdMs: 4000, bubbleWidthPct: 34, bubbleMinLeftPct: 19, bubbleMaxLeftPct: 81 } as const;

export const CABIN_LOOP = { msPerSecond: 1000, maxFrameSeconds: 0.1 } as const;

/** Wick's beacon chain has three lights, and the shrine shows six relic niches. */
export const CABIN_HUB = { beacons: 3, relicNiches: 6 } as const;
