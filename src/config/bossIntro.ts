// Boss entrance cinematic timing and camera: how long the push-in lasts, where it starts, and when the board fades in.
export const BOSS_INTRO = {
  /** Full cinematic length in seconds. */
  seconds: 3,
  /** Length of the card-only version used with reduced motion or Low quality. */
  plainSeconds: 1.5,
  /** Zoom at the start of the push-in, eased back to 1x over `zoomSeconds`. */
  zoomFrom: 1.4,
  zoomSeconds: 2.2,
  /** The board and units fade in over the last `boardFadeSeconds` of the cinematic. */
  boardFadeSeconds: 1,
  plainBoardFadeSeconds: 0.5,
  /** Name card fade-in and fade-out durations. */
  cardInSeconds: 0.5,
  cardOutSeconds: 0.4,
  plainCardSeconds: 0.3,
  /** Focus point of the push-in as fractions of the native view: the boss's upper body. */
  focusX: 0.5,
  focusY: 0.3,
} as const;
