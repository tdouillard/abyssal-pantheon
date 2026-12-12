// Exports the cabin preview to out/cabin/cabin.png and out/cabin/strip.png (crew idle strip); run with tsx.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { DATA_URL_HEAD, runBrowser } from './headless';

const OUT = join('out', 'cabin');
const PAGE = '/scripts/cabin-export/index.html';
const BROWSER_BUDGET_MS = 60_000;
const RESULT_PATTERN = /<pre id="result">([\s\S]*?)<\/pre>/;

interface CabinExport {
  readonly cabin: string;
  readonly strip: string;
  readonly states: string;
}

function parseExport(stdout: string, status: number | null): CabinExport {
  const match = RESULT_PATTERN.exec(stdout);
  if (!match?.[1] || match[1] === 'pending') throw new Error(`Cabin export produced no data (exit ${status})`);
  return JSON.parse(match[1]) as CabinExport;
}

async function main(): Promise<void> {
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  const server = await createServer({ logLevel: 'error', server: { port: 0, host: '127.0.0.1' } });
  await server.listen();
  const address = server.httpServer?.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  const profile = mkdtempSync(join(tmpdir(), 'cabin-export-'));
  try {
    const run = await runBrowser([
      '--headless=new',
      '--disable-gpu',
      `--user-data-dir=${profile}`,
      `--virtual-time-budget=${BROWSER_BUDGET_MS}`,
      '--dump-dom',
      `http://127.0.0.1:${port}${PAGE}`,
    ]);
    const images = parseExport(run.stdout, run.status);
    writeFileSync(join(OUT, 'cabin.png'), Buffer.from(images.cabin.slice(DATA_URL_HEAD.length), 'base64'));
    writeFileSync(join(OUT, 'strip.png'), Buffer.from(images.strip.slice(DATA_URL_HEAD.length), 'base64'));
    writeFileSync(join(OUT, 'states.png'), Buffer.from(images.states.slice(DATA_URL_HEAD.length), 'base64'));
  } finally {
    await server.close();
    rmSync(profile, { recursive: true, force: true });
  }
  console.log(`Exported cabin preview to ${OUT}`);
}

await main();
