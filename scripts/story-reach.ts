// Story reach: how often each story is scheduled over many seeded runs, and how many side stories a run gets.
// Usage: npx tsx scripts/story-reach.ts [runs=200] [firstSeed=1]
import { Run } from '../src/core/run/run';
import { createContent } from '../src/data/content';

const DEFAULT_RUNS = 200;
const PERCENT = 100;
const BRANCH_IDS: readonly string[] = ['straitOfTeeth', 'longSong', 'brineMother'];

const runs = Number(process.argv[2] ?? DEFAULT_RUNS);
const firstSeed = Number(process.argv[3] ?? 1);
const content = createContent();
const reached = new Map<string, number>();
let sideTotal = 0;

for (let seed = firstSeed; seed < firstSeed + runs; seed++) {
  const ids = [...new Set(Run.create(content, seed).state.stories.map((entry) => entry.storyId))];
  for (const id of ids) reached.set(id, (reached.get(id) ?? 0) + 1);
  sideTotal += ids.filter((id) => !content.stories.get(id).spine).length;
}

const pct = (count: number): string => `${((count / runs) * PERCENT).toFixed(1)}%`;
console.log(`Runs: ${runs} (seeds ${firstSeed}..${firstSeed + runs - 1})`);
console.log(`Average side stories per run: ${(sideTotal / runs).toFixed(2)}`);
const rows = content.stories
  .all()
  .filter((story) => !story.spine)
  .map((story) => [story.id, reached.get(story.id) ?? 0] as const)
  .sort((a, b) => b[1] - a[1]);
for (const [id, count] of rows) console.log(`${BRANCH_IDS.includes(id) ? '*' : ' '} ${id.padEnd(16)} ${pct(count).padStart(6)}`);
const branchRuns = [...new Set(BRANCH_IDS.flatMap((id) => (reached.has(id) ? [id] : [])))].length;
console.log(`Boss branches reached at least once: ${branchRuns} of ${BRANCH_IDS.length} (* = boss branch)`);
