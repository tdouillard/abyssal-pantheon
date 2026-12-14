// Pure summary of a finished run for the epilogue page: the counts it reports, in the order the page lists them. No DOM.
import type { RunStats } from '../../core/run/state';
import type { UiKey } from '../../i18n';

export interface EpilogueFact {
  readonly key: UiKey;
  readonly value: number;
}

/** The run's counts and the pearls banked for it, in epilogue order. */
export function epilogueFacts(stats: RunStats, pearls: number): EpilogueFact[] {
  return [
    { key: 'end.fact.won', value: stats.roundsWon },
    { key: 'end.fact.lost', value: stats.roundsLost },
    { key: 'end.fact.bosses', value: stats.bossesKilled },
    { key: 'end.fact.gold', value: stats.goldEarned },
    { key: 'end.fact.pearls', value: pearls },
  ];
}
