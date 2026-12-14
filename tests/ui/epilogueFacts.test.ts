import { describe, expect, it } from 'vitest';
import { epilogueFacts } from '../../src/ui/game/epilogueFacts';

describe('epilogueFacts', () => {
  it('lists the run counts and pearls in page order', () => {
    const stats = { roundsWon: 9, roundsLost: 2, bossesKilled: 1, goldEarned: 140, storiesSeen: [], chaptersSeen: [] };
    expect(epilogueFacts(stats, 12).map((fact) => [fact.key, fact.value])).toEqual([
      ['end.fact.won', 9],
      ['end.fact.lost', 2],
      ['end.fact.bosses', 1],
      ['end.fact.gold', 140],
      ['end.fact.pearls', 12],
    ]);
  });
});
