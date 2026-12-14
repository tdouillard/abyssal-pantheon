// Boss entrance timing: push-in curve, board fade, card fades, and once-per-run entrance keys.
import { describe, expect, it } from 'vitest';
import { BOSS_INTRO } from '../../src/config/bossIntro';
import { claimEntrance, entranceKey, introFrame, introTiming } from '../../src/ui/game/bossIntroTiming';

const FULL = introTiming(true);
const PLAIN = introTiming(false);

describe('boss entrance timing', () => {
  it('starts zoomed in on the focus point and ends at rest', () => {
    const start = introFrame(FULL, 0);
    expect(start.zoom).toBeCloseTo(BOSS_INTRO.zoomFrom);
    expect(start.pan).toBe(1);
    const end = introFrame(FULL, BOSS_INTRO.zoomSeconds);
    expect(end.zoom).toBeCloseTo(1);
    expect(end.pan).toBeCloseTo(0);
  });

  it('eases the zoom back monotonically and never overshoots 1x', () => {
    let last = Infinity;
    for (let s = 0; s <= BOSS_INTRO.zoomSeconds + 1; s += 0.1) {
      const { zoom } = introFrame(FULL, s);
      expect(zoom).toBeLessThanOrEqual(last + 1e-9);
      expect(zoom).toBeGreaterThanOrEqual(1 - 1e-9);
      last = zoom;
    }
  });

  it('keeps the board hidden until the last second, then fades it fully in', () => {
    const cut = BOSS_INTRO.seconds - BOSS_INTRO.boardFadeSeconds;
    expect(introFrame(FULL, cut - 0.01).boardAlpha).toBe(0);
    expect(introFrame(FULL, cut + BOSS_INTRO.boardFadeSeconds / 2).boardAlpha).toBeCloseTo(0.5);
    expect(introFrame(FULL, BOSS_INTRO.seconds).boardAlpha).toBe(1);
  });

  it('fades the name card in from nothing and out before the end', () => {
    expect(introFrame(FULL, 0).cardAlpha).toBe(0);
    expect(introFrame(FULL, 1.5).cardAlpha).toBe(1);
    expect(introFrame(FULL, BOSS_INTRO.seconds).cardAlpha).toBe(0);
  });

  it('is done exactly when the cinematic length has passed', () => {
    expect(introFrame(FULL, BOSS_INTRO.seconds - 0.01).done).toBe(false);
    expect(introFrame(FULL, BOSS_INTRO.seconds).done).toBe(true);
  });

  it('plays the card alone with no zoom when motion is reduced', () => {
    for (const s of [0, 0.5, 1, BOSS_INTRO.plainSeconds]) {
      const frame = introFrame(PLAIN, s);
      expect(frame.zoom).toBe(1);
      expect(frame.pan).toBe(0);
    }
    expect(introFrame(PLAIN, BOSS_INTRO.plainSeconds).done).toBe(true);
    expect(introFrame(PLAIN, BOSS_INTRO.plainSeconds - BOSS_INTRO.plainBoardFadeSeconds).boardAlpha).toBe(0);
  });
});

describe('boss entrance keys', () => {
  it('claims a boss round once per run', () => {
    const seen = new Set<string>();
    const key = entranceKey(7, 4, 'kraken');
    expect(claimEntrance(seen, key)).toBe(true);
    expect(claimEntrance(seen, key)).toBe(false);
  });

  it('treats another run, round or boss as a new entrance', () => {
    const seen = new Set<string>();
    claimEntrance(seen, entranceKey(7, 4, 'kraken'));
    expect(claimEntrance(seen, entranceKey(8, 4, 'kraken'))).toBe(true);
    expect(claimEntrance(seen, entranceKey(7, 9, 'kraken'))).toBe(true);
    expect(claimEntrance(seen, entranceKey(7, 4, 'tiamat'))).toBe(true);
  });
});
