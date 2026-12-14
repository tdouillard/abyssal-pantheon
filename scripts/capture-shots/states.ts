// Builds saved-run JSON states (battle, bosses, Wick story, recap) that the capture script loads through localStorage.
// Usage: tsx scripts/capture-shots/states.ts <outDir>
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { botPlan } from '../../src/core/bot';
import { WaveKind } from '../../src/core/content/wave';
import { beginRound } from '../../src/core/run/rounds';
import { Run } from '../../src/core/run/run';
import { totalRounds } from '../../src/core/run/route';
import { Phase, type RunState } from '../../src/core/run/state';
import { createContent } from '../../src/data/content';
import { ComponentId, UnitId } from '../../src/data/ids';

const content = createContent();
const SEED = 7;
const WICK_ROUND = 4;
const LOW_GOLD = 3;
const VOYAGE_ROUND_FALLBACK = 6;
const VOYAGE_SEED_TRIES = 20;
const LEVEL = 7;
const ROSTER: Array<[string, number, number, number]> = [
  [UnitId.ReefWarden, 2, 3, 0],
  [UnitId.CoralKnight, 2, 1, 0],
  [UnitId.BrineKnight, 1, 5, 0],
  [UnitId.StormCaller, 2, 2, 3],
  [UnitId.PearlDiver, 1, 4, 2],
  [UnitId.TideAcolyte, 2, 3, 3],
  [UnitId.WispLantern, 1, 5, 3],
];

function fresh(round: number): RunState {
  const state = Run.create(content, SEED).state;
  state.level = LEVEL;
  state.board = ROSTER.map(([defId, star, col, row], i) => ({
    unit: { uid: 100 + i, defId, star, items: i < 3 ? [ComponentId.Plate] : [] },
    col,
    row,
  }));
  state.roundIndex = round;
  beginRound(state, content);
  return state;
}

function bossRounds(): number[] {
  const probe = Run.create(content, SEED).state;
  return probe.waves.flatMap((id, i) => (content.waves.get(id).kind === WaveKind.Boss ? [i] : []));
}

function plan(state: RunState): RunState {
  state.pending = [];
  state.phase = Phase.Plan;
  return state;
}

/** Plays the bot until `round` is reached (a few seeds, since the bot can lose early), so the journal is real. */
function voyageAt(round: number): RunState {
  for (let seed = SEED; seed < SEED + VOYAGE_SEED_TRIES; seed++) {
    const run = Run.create(content, seed);
    while (run.state.roundIndex < round && run.state.phase !== Phase.Ended) {
      botPlan(run);
      if (run.state.phase !== Phase.Plan) break;
      const sim = run.startCombat();
      if (sim) run.finishCombat(sim.run());
      run.next();
    }
    if (run.state.roundIndex >= round && run.state.phase === Phase.Plan) {
      botPlan(run);
      return run.state;
    }
  }
  throw new Error(`no seed reached round ${round}`);
}

const out = process.argv[2] ?? '.';
mkdirSync(out, { recursive: true });
const save = (name: string, state: RunState): void => writeFileSync(join(out, `${name}.json`), JSON.stringify(state));

save('battle', plan(fresh(2)));
bossRounds().forEach((round, i) => save(`boss${i}`, plan(fresh(round))));
const wick = fresh(WICK_ROUND);
wick.gold = LOW_GOLD;
save('wick', wick);
const recap = plan(fresh(totalRounds(content) - 1));
recap.stats = {
  roundsWon: 17,
  roundsLost: 3,
  bossesKilled: 2,
  goldEarned: 212,
  storiesSeen: ['wickShallows', 'bellOfYs'],
  chaptersSeen: recap.stats.chaptersSeen,
};
save('recap', recap);
save('voyage', voyageAt((bossRounds()[0] ?? VOYAGE_ROUND_FALLBACK - 1) + 1));
console.log('boss rounds', bossRounds(), 'total', totalRounds(content));
