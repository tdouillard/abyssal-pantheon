// Headless balance simulator: plays many seeded runs with the bot and reports win rate and run length.
// Usage: npm run balance -- [runs=200] [firstSeed=1]
import { botPlayRun } from '../src/core/bot';
import { roundInfo } from '../src/core/run/route';
import { Run } from '../src/core/run/run';
import { RunOutcome } from '../src/core/run/state';
import { createContent } from '../src/data/content';

const DEFAULT_RUNS = 200;
const PERCENT = 100;

const runs = Number(process.argv[2] ?? DEFAULT_RUNS);
const firstSeed = Number(process.argv[3] ?? 1);
const content = createContent();

let wins = 0;
let totalRounds = 0;
let totalHull = 0;
const deaths: Record<string, number> = {};
const lossesByRound: Record<string, number> = {};
const started = Date.now();

for (let seed = firstSeed; seed < firstSeed + runs; seed++) {
  const run = Run.create(content, seed);
  run.bus.on('roundEnded', (report) => {
    if (!report.won) lossesByRound[report.label] = (lossesByRound[report.label] ?? 0) + 1;
  });
  botPlayRun(run);
  const state = run.state;
  totalRounds += state.roundIndex;
  if (state.outcome === RunOutcome.Victory) {
    wins += 1;
    totalHull += state.hull;
  } else {
    const label = roundInfo(content, Math.max(0, state.roundIndex - 1))?.label ?? '?';
    deaths[label] = (deaths[label] ?? 0) + 1;
  }
}

const pct = (value: number): string => `${((value / runs) * PERCENT).toFixed(1)}%`;
console.log(`Runs: ${runs} (seeds ${firstSeed}..${firstSeed + runs - 1}) in ${Date.now() - started} ms`);
console.log(`Win rate: ${pct(wins)}  (target 30-50%)`);
console.log(`Average run length: ${(totalRounds / runs).toFixed(1)} rounds`);
console.log(`Average Hull left on wins: ${wins ? (totalHull / wins).toFixed(1) : '-'}`);
console.log('Defeats by final round:', deaths);
console.log('Lost rounds by label:', lossesByRound);
