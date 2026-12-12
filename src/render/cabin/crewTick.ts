// Shared idle timing for the crew: a 9-frame cycle of breath, blink, head turns and weight shifts, plus the wave sway for reactions.
const IDLE_FPS = 4;
export const IDLE_FRAMES = 9;
const BREATH_CYCLE: readonly number[] = [0, 0, 1, 1, 1, 0, 0, 1, 0];
const TURN_CYCLE: readonly number[] = [0, 0, 0, 0, 0, 0, 1, 1, 0];
const SHIFT_CYCLE: readonly number[] = [0, 0, 0, 1, 1, 0, 0, 0, 0];
const BLINK_FRAME = 4;
const SWAY_RATE = 12;
const SWAY_PIXELS = 2;

/** Animation state of one crew member for this instant. */
export interface CrewTick {
  readonly frame: number;
  readonly breath: number;
  readonly blink: boolean;
  readonly turn: number;
  readonly shift: number;
}

/** Idle frame for time t; `offset` staggers the crew so they do not move in unison. */
export function crewTick(t: number, offset: number): CrewTick {
  const frame = (Math.floor(t * IDLE_FPS) + offset) % IDLE_FRAMES;
  return {
    frame,
    breath: BREATH_CYCLE[frame] ?? 0,
    blink: frame === BLINK_FRAME,
    turn: TURN_CYCLE[frame] ?? 0,
    shift: SHIFT_CYCLE[frame] ?? 0,
  };
}

/** Small side-to-side offset for a waving hand, in pixels. */
export function waveSway(t: number): number {
  return Math.round(Math.sin(t * SWAY_RATE) * SWAY_PIXELS);
}
