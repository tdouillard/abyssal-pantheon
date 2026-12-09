// Spine persistence: chapter counter and codex chapters bank at run end, and old saves load with defaults.
import { describe, expect, it } from 'vitest';
import { SPINE } from '../../src/config/balance';
import { chapterKey, OutcomeKind } from '../../src/core/content/story';
import { bankRun, emptyMeta } from '../../src/core/meta';
import { applyOutcomes } from '../../src/core/run/outcomes';
import { Run } from '../../src/core/run/run';
import { metaSchema } from '../../src/platform/schemas';
import { Rng } from '../../src/utils/rng';
import { content } from '../helpers';

const SEED = 5;

describe('spine meta', () => {
  it('a Chapter outcome only ever raises the run chapter and records its codex id', () => {
    const state = Run.create(content, SEED).state;
    const rng = new Rng(SEED);
    applyOutcomes(state, content, [{ kind: OutcomeKind.Chapter, amount: 2 }], rng);
    applyOutcomes(state, content, [{ kind: OutcomeKind.Chapter, amount: 1 }], rng);
    expect(state.chapter).toBe(2);
    expect(state.stats.chaptersSeen).toContain(chapterKey(2));
  });

  it('banking a run keeps the highest chapter and fills the codex', () => {
    const meta = emptyMeta();
    meta.chapter = 1;
    const state = Run.create(content, SEED).state;
    state.chapter = SPINE.zoneChapters;
    state.stats.chaptersSeen = [chapterKey(1), chapterKey(SPINE.zoneChapters)];
    bankRun(meta, state, true);
    expect(meta.chapter).toBe(SPINE.zoneChapters);
    expect(meta.codex.chapters).toEqual([chapterKey(1), chapterKey(SPINE.zoneChapters)]);
    state.chapter = 0;
    bankRun(meta, state, false);
    expect(meta.chapter).toBe(SPINE.zoneChapters);
  });

  it('migrates an old meta save without chapter fields', () => {
    const old: Record<string, unknown> = { ...emptyMeta(), codex: { units: [], worlds: [], bosses: [], stories: [] } };
    delete old.chapter;
    const parsed = metaSchema.parse(old);
    expect(parsed.chapter).toBe(0);
    expect(parsed.codex.chapters).toEqual([]);
  });
});
