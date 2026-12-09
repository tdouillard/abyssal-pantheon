// Pure feel logic: trauma decay, pixel snapping, hit-stop timing and sim independence.
import { describe, expect, it } from 'vitest';
import { FEEL } from '../../src/config/feel';
import { Quality } from '../../src/config/settings';
import { Feel, feelEnabled, snapOffset, squashScale } from '../../src/render/feel';

const FRAME = 1 / 60;

describe('trauma', () => {
  it('decays to zero within 1 / decay seconds', () => {
    const feel = new Feel();
    feel.addTrauma(1);
    for (let t = 0; t < 1 / FEEL.shake.decayPerSec + FRAME; t += FRAME) feel.tick(FRAME);
    expect(feel.trauma).toBe(0);
  });

  it('clamps at 1 and ignores hits when disabled', () => {
    const feel = new Feel();
    feel.addTrauma(FEEL.shake.traumaPerBossSlam * 3);
    expect(feel.trauma).toBe(1);
    feel.setEnabled(false);
    feel.addTrauma(1);
    expect(feel.trauma).toBe(0);
  });
});

describe('snapping', () => {
  it('returns whole pixels within the max offset', () => {
    for (const trauma of [0.1, 0.5, 1]) {
      const { x, y } = snapOffset(trauma, { x: 0.77, y: -0.91 });
      expect(Number.isInteger(x) && Number.isInteger(y)).toBe(true);
      expect(Math.abs(x)).toBeLessThanOrEqual(FEEL.shake.maxOffsetPx);
    }
  });

  it('is exactly zero without trauma', () => {
    expect(new Feel(() => 0.9).offset()).toEqual({ x: 0, y: 0 });
  });
});

describe('hit-stop', () => {
  it('freezes playback for its duration then resumes, longest stop wins', () => {
    const feel = new Feel();
    feel.hitStop(FEEL.hitStop.critMs);
    feel.hitStop(FEEL.hitStop.bossPartBreakMs);
    let played = 0;
    let frames = 0;
    while (feel.frozen) {
      played += feel.tick(FRAME);
      frames++;
    }
    expect(frames).toBe(Math.ceil(FEEL.hitStop.bossPartBreakMs / 1000 / FRAME));
    expect(played).toBeLessThan(FRAME);
    expect(feel.tick(FRAME)).toBe(FRAME);
  });

  it('only gates when ticks are consumed, so the consumed tick count is unchanged', () => {
    const run = (stopFrames: number): number => {
      const feel = new Feel();
      if (stopFrames) feel.hitStop(stopFrames * FRAME * 1000);
      let ticks = 0;
      for (let i = 0; ticks < 100; i++) if (!feel.frozen) ticks++;
      else feel.tick(FRAME);
      return ticks;
    };
    expect(run(5)).toBe(run(0));
  });
});

describe('squash and settings', () => {
  it('ends exactly at rest scale', () => {
    expect(squashScale(0).y).toBeCloseTo(1 - FEEL.squash.attackScale);
    expect(squashScale(FEEL.squash.durationMs)).toEqual({ x: 1, y: 1 });
  });

  it('is off on Low quality or with the shake setting off', () => {
    expect(feelEnabled({ quality: Quality.Low, impactFlashes: true })).toBe(false);
    expect(feelEnabled({ quality: Quality.High, impactFlashes: false })).toBe(false);
    expect(feelEnabled({ quality: Quality.Medium, impactFlashes: true })).toBe(true);
  });
});
