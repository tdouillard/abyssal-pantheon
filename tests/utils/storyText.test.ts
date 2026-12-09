import { describe, expect, it } from 'vitest';
import { STORY_SCENE } from '../../src/config/settings';
import { pushCapped } from '../../src/utils/backlog';
import { shouldAnimateText, typedLength, typingDuration, visibleText } from '../../src/utils/typewriter';

describe('typewriter', () => {
  it('reveals one character per pace interval and clamps to the line', () => {
    expect(typedLength(10, 0, 35)).toBe(0);
    expect(typedLength(10, 70, 35)).toBe(2);
    expect(typedLength(10, 10_000, 35)).toBe(10);
    expect(typedLength(10, -50, 35)).toBe(0);
  });

  it('shows everything when the pace is zero', () => {
    expect(typedLength(10, 0, 0)).toBe(10);
  });

  it('never cuts an emoji in half', () => {
    expect(visibleText('🔔ab', 35, 35)).toBe('🔔');
    expect(typingDuration('🔔ab', 35)).toBe(3 * 35);
  });

  it('skips animation for the setting or reduced motion', () => {
    expect(shouldAnimateText(false, false)).toBe(true);
    expect(shouldAnimateText(true, false)).toBe(false);
    expect(shouldAnimateText(false, true)).toBe(false);
  });
});

describe('backlog', () => {
  it('keeps only the newest entries up to the configured size', () => {
    let log: number[] = [];
    for (let i = 0; i < STORY_SCENE.backlogSize + 5; i++) log = pushCapped(log, i, STORY_SCENE.backlogSize);
    expect(log).toHaveLength(STORY_SCENE.backlogSize);
    expect(log[log.length - 1]).toBe(STORY_SCENE.backlogSize + 4);
    expect(log[0]).toBe(5);
  });

  it('does not repeat the last entry and empties at cap 0', () => {
    expect(pushCapped(['a'], 'a', 5)).toEqual(['a']);
    expect(pushCapped(['a'], 'b', 0)).toEqual([]);
  });
});
