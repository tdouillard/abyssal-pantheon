// Temporary debug helper: plays a seeded run with the bot and prints the fight of one round.
import { botPlan } from '../src/core/bot';
import { EventKind } from '../src/core/combat/types';
import { Run } from '../src/core/run/run';
import { Phase } from '../src/core/run/state';
import { createContent } from '../src/data/content';

const content = createContent();
const seed = Number(process.argv[2] ?? 1);
const target = Number(process.argv[3] ?? 24);
const run = Run.create(content, seed);
while (run.state.phase !== Phase.Ended) {
  botPlan(run);
  const index = run.state.roundIndex;
  const sim = run.startCombat();
  if (!sim) {
    run.next();
    continue;
  }
  const counts: Record<string, number> = {};
  while (!sim.result) for (const e of sim.step()) counts[e.kind] = (counts[e.kind] ?? 0) + 1;
  if (index === target) {
    console.log('level', run.state.level, 'board', run.state.board.map((s) => `${s.unit.defId}${s.unit.star}[${s.unit.items.length}]`).join(' '));
    console.log(sim.result!.winner, 'ticks', sim.result!.ticks, counts[EventKind.Phase], counts);
    for (const u of sim.units) console.log(` ${u.team} ${u.defId}${u.partId ? '/' + u.partId : ''} hp ${Math.round(u.hp)}/${Math.round(u.stats.hp)} dealt ${Math.round(u.damageDealt)} pos ${u.pos.col},${u.pos.row}`);
    break;
  }
  run.finishCombat(sim.result!);
  run.next();
}
