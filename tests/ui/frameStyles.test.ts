// Checks the whole-number pixel scale that keeps UI frame pixels matched to the game's pixels.
import { describe, expect, it } from 'vitest';
import { pixelScale } from '../../src/ui/frameStyles';

describe('pixelScale', () => {
  it('matches the 640x360 grid at whole-number multiples', () => {
    expect(pixelScale(640, 360)).toBe(1);
    expect(pixelScale(1280, 720)).toBe(2);
    expect(pixelScale(1920, 1080)).toBe(3);
    expect(pixelScale(2560, 1440)).toBe(4);
  });

  it('rounds down so frames never scale to a fraction', () => {
    expect(pixelScale(1900, 1000)).toBe(2);
    expect(pixelScale(1279, 719)).toBe(1);
  });

  it('never goes below one, even in a tiny window', () => {
    expect(pixelScale(200, 120)).toBe(1);
    expect(pixelScale(0, 0)).toBe(1);
  });
});
