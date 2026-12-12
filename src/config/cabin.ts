// Cabin pacing: how long a speech bubble stays up after its line is typed, and the art loop's time step.
export const CABIN_TALK = { holdMs: 4000, bubbleWidthPct: 34, bubbleMinLeftPct: 19, bubbleMaxLeftPct: 81 } as const;

export const CABIN_LOOP = { msPerSecond: 1000, maxFrameSeconds: 0.1 } as const;
