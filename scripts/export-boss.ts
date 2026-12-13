// Exports every boss arena (back, body and glow composited) to out/boss/<id>.png via headless Chrome; run with tsx.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { DATA_URL_HEAD, runBrowser } from './headless';

const OUT = process.env.BOSS_OUT ?? join('out', 'boss');
const PAGE = '/scripts/boss-export/index.html';
const BROWSER_BUDGET_MS = 120_000;
const RESULT_PATTERN = /<pre id="result">([\s\S]*?)<\/pre>/;

async function main(): Promise<void> {
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  const server = await createServer({ logLevel: 'error', server: { port: 0, host: '127.0.0.1' } });
  await server.listen();
  const address = server.httpServer?.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  const profile = mkdtempSync(join(tmpdir(), 'boss-export-'));
  try {
    const run = await runBrowser(['--headless=new', '--disable-gpu', `--user-data-dir=${profile}`, `--virtual-time-budget=${BROWSER_BUDGET_MS}`, '--dump-dom', `http://127.0.0.1:${port}${PAGE}`]);
    const match = RESULT_PATTERN.exec(run.stdout);
    if (!match?.[1] || match[1] === 'pending') throw new Error(`Boss export produced no data (exit ${run.status})`);
    const images = JSON.parse(match[1]) as Record<string, string>;
    for (const [name, url] of Object.entries(images)) writeFileSync(join(OUT, `${name}.png`), Buffer.from(url.slice(DATA_URL_HEAD.length), 'base64'));
  } finally {
    await server.close();
    rmSync(profile, { recursive: true, force: true });
  }
  console.log(`Exported boss arenas to ${OUT}`);
}

await main();
