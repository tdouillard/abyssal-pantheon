// Story portraits: every speaker has 24x24 art with an outline, a bounded palette and a silhouette no other speaker shares.
import { describe, expect, it } from 'vitest';
import { PORTRAIT_ART } from '../../src/render/pixel/portraits';
import { PORTRAIT_SIZE, paintPortrait } from '../../src/render/pixel/portraits/paint';
import { content } from '../helpers';

const MAX_COLOURS = 32;
const MIN_COLOURS = 8;
const MIN_COVERAGE = 0.3;
const MAX_COVERAGE = 0.9;
const RGBA = 4;

const painted = (id: string): Uint8ClampedArray => paintPortrait(PORTRAIT_ART[id] ?? { colors: {}, ops: [] });
const mask = (rgba: Uint8ClampedArray): string => Array.from({ length: rgba.length / RGBA }, (_, i) => (rgba[i * RGBA + 3] ? '#' : '.')).join('');
const colours = (rgba: Uint8ClampedArray): Set<string> => new Set(Array.from({ length: rgba.length / RGBA }, (_, i) => rgba.slice(i * RGBA, i * RGBA + 3).join(',') + (rgba[i * RGBA + 3] ? '' : 'x')));

describe('story portraits', () => {
  it('has art for every speaker in the content', () => {
    content.speakers.all().forEach((speaker) => expect(PORTRAIT_ART[speaker.id], speaker.id).toBeDefined());
  });

  it('paints 24x24 bytes, deterministically', () => {
    content.speakers.all().forEach((speaker) => {
      const first = painted(speaker.id);
      expect(first.length).toBe(PORTRAIT_SIZE * PORTRAIT_SIZE * RGBA);
      expect(Array.from(painted(speaker.id))).toEqual(Array.from(first));
    });
  });

  it('keeps each portrait inside a small colour budget and not empty or flooded', () => {
    content.speakers.all().forEach((speaker) => {
      const rgba = painted(speaker.id);
      const opaque = mask(rgba).split('').filter((c) => c === '#').length / (PORTRAIT_SIZE * PORTRAIT_SIZE);
      const count = [...colours(rgba)].filter((c) => !c.endsWith('x')).length;
      expect(count, `${speaker.id} colours`).toBeLessThanOrEqual(MAX_COLOURS);
      expect(count, `${speaker.id} colours`).toBeGreaterThanOrEqual(MIN_COLOURS);
      expect(opaque, `${speaker.id} coverage`).toBeGreaterThan(MIN_COVERAGE);
      expect(opaque, `${speaker.id} coverage`).toBeLessThan(MAX_COVERAGE);
    });
  });

  it('gives every speaker a distinct silhouette', () => {
    const masks = content.speakers.all().map((speaker) => mask(painted(speaker.id)));
    expect(new Set(masks).size).toBe(masks.length);
  });

  it('manifest key of each speaker names its id', () => {
    content.speakers.all().forEach((speaker) => expect(speaker.portraitKey).toContain(speaker.id));
  });
});
