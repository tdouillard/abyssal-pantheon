// Pure timing for the boss entrance: the push-in curve, the card fades and when the board appears. No DOM.
import { BOSS_INTRO } from '../../config/bossIntro';

export interface IntroTiming {
  readonly seconds: number;
  readonly zoomFrom: number;
  readonly zoomSeconds: number;
  readonly boardFadeSeconds: number;
  readonly cardInSeconds: number;
  readonly cardOutSeconds: number;
}

/** One frame of the entrance: camera zoom and pan weight, board and card opacity, and whether it is over. */
export interface IntroFrame {
  readonly zoom: number;
  /** 1 at the start (view centred on the focus point), 0 once the view is back to rest. */
  readonly pan: number;
  readonly boardAlpha: number;
  readonly cardAlpha: number;
  readonly done: boolean;
}

/** The full push-in, or the card-only version used with reduced motion and Low quality. */
export function introTiming(cinematic: boolean): IntroTiming {
  if (!cinematic) {
    return {
      seconds: BOSS_INTRO.plainSeconds,
      zoomFrom: 1,
      zoomSeconds: 0,
      boardFadeSeconds: BOSS_INTRO.plainBoardFadeSeconds,
      cardInSeconds: BOSS_INTRO.plainCardSeconds,
      cardOutSeconds: BOSS_INTRO.plainCardSeconds,
    };
  }
  return {
    seconds: BOSS_INTRO.seconds,
    zoomFrom: BOSS_INTRO.zoomFrom,
    zoomSeconds: BOSS_INTRO.zoomSeconds,
    boardFadeSeconds: BOSS_INTRO.boardFadeSeconds,
    cardInSeconds: BOSS_INTRO.cardInSeconds,
    cardOutSeconds: BOSS_INTRO.cardOutSeconds,
  };
}

const CUBIC = 3;
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
const easeOutCubic = (x: number): number => 1 - (1 - x) ** CUBIC;

/** The frame `elapsed` seconds into the entrance. Zoom eases out; the board fades in during the last stretch. */
export function introFrame(timing: IntroTiming, elapsed: number): IntroFrame {
  const eased = timing.zoomSeconds > 0 ? easeOutCubic(clamp01(elapsed / timing.zoomSeconds)) : 1;
  const boardStart = timing.seconds - timing.boardFadeSeconds;
  const cardIn = clamp01(elapsed / timing.cardInSeconds);
  const cardOut = clamp01((timing.seconds - elapsed) / timing.cardOutSeconds);
  return {
    zoom: timing.zoomFrom + (1 - timing.zoomFrom) * eased,
    pan: 1 - eased,
    boardAlpha: clamp01((elapsed - boardStart) / timing.boardFadeSeconds),
    cardAlpha: Math.min(cardIn, cardOut),
    done: elapsed >= timing.seconds,
  };
}

/** One entrance per boss round per run: the seed tells runs apart, the round and boss tell rounds apart. */
export function entranceKey(seed: number, roundIndex: number, bossId: string): string {
  return `${seed}:${roundIndex}:${bossId}`;
}

/** True the first time a key is seen (and records it); false for every repeat. */
export function claimEntrance(seen: Set<string>, key: string): boolean {
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
}
