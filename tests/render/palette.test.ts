// Palette budgets: unit sprites are rendered in-process; backdrops and bosses are checked from out/art when exported.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { UNIT_RATCHET, UNIT_SAMPLE, UNIT_TEST_COUNT } from '../../src/config/art';
import { AnimState } from '../../src/render/pixel/poses';
import { renderFrame } from '../../src/render/pixel/spriteCache';
import { ArtKind, budgetProblems, type ArtRecord } from '../../src/utils/artBudget';
import { measurePixels } from '../../src/utils/pixelStats';
import { encodePng, decodePng } from '../../src/utils/png';
import { content } from '../helpers';

const STATS_FILE = join('out', 'art', 'stats.json');

describe('pixel stats', () => {
  it('counts colours, strays and doubled tiles', () => {
    const rgba = new Uint8ClampedArray(16 * 16 * 4).fill(255);
    rgba.set([10, 20, 30, 255], 0);
    const stats = measurePixels({ width: 16, height: 16, rgba });
    expect(stats.colors).toBe(2);
    expect(stats.strayShare).toBeCloseTo(1 / 256);
    expect(stats.rawStrayShare).toBeCloseTo(1 / 256);
  });

  const flat = (size: number, rgb: readonly number[]): Uint8ClampedArray => {
    const rgba = new Uint8ClampedArray(size * size * 4);
    for (let i = 0; i < size * size; i++) rgba.set([...rgb, 255], i * 4);
    return rgba;
  };
  const paint = (rgba: Uint8ClampedArray, size: number, x: number, y: number, rgb: readonly number[]): void =>
    rgba.set([...rgb, 255], (y * size + x) * 4);
  const SIZE = 16;
  const BASE = [20, 60, 90];
  const FAR = [255, 40, 200];
  const NEAR = [40, 80, 110];

  it('flags lone far-colour specks as stray', () => {
    const rgba = flat(SIZE, BASE);
    paint(rgba, SIZE, 3, 3, FAR);
    paint(rgba, SIZE, 10, 11, FAR);
    expect(measurePixels({ width: SIZE, height: SIZE, rgba }).strayShare).toBeCloseTo(2 / (SIZE * SIZE));
  });

  it('flags a far-colour dot in a corner (outside the ramp, no dither repeat)', () => {
    const rgba = flat(SIZE, BASE);
    paint(rgba, SIZE, 0, 0, FAR);
    expect(measurePixels({ width: SIZE, height: SIZE, rgba }).strayShare).toBeCloseTo(1 / (SIZE * SIZE));
  });

  it('does not flag an ordered-dither lattice', () => {
    const rgba = flat(SIZE, BASE);
    for (let y = 1; y < SIZE - 1; y += 2) for (let x = 1; x < SIZE - 1; x += 2) paint(rgba, SIZE, x, y, FAR);
    const stats = measurePixels({ width: SIZE, height: SIZE, rgba });
    expect(stats.rawStrayShare).toBeGreaterThan(0);
    expect(stats.strayShare).toBe(0);
  });

  it('does not flag a ramp-tone glint with differing sides', () => {
    const rgba = flat(SIZE, BASE);
    paint(rgba, SIZE, 8, 8, NEAR);
    const stats = measurePixels({ width: SIZE, height: SIZE, rgba });
    expect(stats.rawStrayShare).toBeCloseTo(1 / (SIZE * SIZE));
    expect(stats.strayShare).toBe(0);
  });

  it('round-trips PNG encoding', () => {
    const rgba = new Uint8ClampedArray([1, 2, 3, 255, 4, 5, 6, 0]);
    expect(Array.from(decodePng(encodePng({ width: 2, height: 1, rgba })).rgba)).toEqual(Array.from(rgba));
  });
});

describe('unit sprites (ratchet ceiling, see UNIT_RATCHET)', () => {
  const units = content.units.all().slice(0, UNIT_TEST_COUNT);
  const relax = { colors: UNIT_RATCHET.colorSlack, stray: UNIT_RATCHET.strayShare };
  it.each(units.map((u) => [u.id, u] as const))(
    '%s stays inside the palette ceiling in every state and facing',
    (_id, def) => {
      for (const state of Object.values(AnimState)) {
        for (let facing = 0; facing < UNIT_SAMPLE.facings; facing++) {
          const { rgba, box } = renderFrame(def, facing, state, UNIT_SAMPLE.frame, null);
          const problems = budgetProblems(
            ArtKind.Unit,
            measurePixels({ width: box.size, height: box.size, rgba }),
            relax,
          );
          expect(problems, `${state} facing ${facing}`).toEqual([]);
        }
      }
    },
  );
});

// Backdrops and bosses need a browser, so they are checked from `npm run art:export` output. The block is skipped only
// when that output (out/art/stats.json) does not exist.
describe.skipIf(!existsSync(STATS_FILE))('exported backdrops and bosses', () => {
  const records = existsSync(STATS_FILE) ? (JSON.parse(readFileSync(STATS_FILE, 'utf8')) as ArtRecord[]) : [];
  it('covers all 20 worlds', () => {
    expect(records.filter((r) => r.kind === ArtKind.BackgroundFar)).toHaveLength(content.worlds.all().length);
  });
  it.each(records.filter((r) => r.kind !== ArtKind.Unit).map((r) => [r.file, r] as const))(
    '%s is inside budget',
    (_file, record) => {
      expect(budgetProblems(record.kind, record)).toEqual([]);
    },
  );
  it('has PNG files on disk', () => {
    expect(readdirSync(join('out', 'art', 'backgrounds')).length).toBeGreaterThan(0);
  });
});
