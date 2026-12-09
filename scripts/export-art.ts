// Exports generated art to out/art/<category>/<id>.png plus out/art/stats.json (run with tsx).
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { UNIT_SAMPLE } from '../src/config/art';
import { createContent } from '../src/data/content';
import { AnimState } from '../src/render/pixel/poses';
import { renderFrame } from '../src/render/pixel/spriteCache';
import { ArtKind, type ArtRecord } from '../src/utils/artBudget';
import { measurePixels } from '../src/utils/pixelStats';
import { decodePng, encodePng } from '../src/utils/png';

const OUT = join('out', 'art');
const PAGE = '/scripts/art-export/index.html';
const BROWSER_BUDGET_MS = 120_000;
const EDGE_PATHS = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
];
const DATA_URL_HEAD = 'data:image/png;base64,';

function save(file: string, data: Buffer): void {
  const path = join(OUT, file);
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, data);
}

function exportUnits(records: ArtRecord[]): void {
  const states = Object.values(AnimState);
  for (const def of createContent().units.all()) {
    let worst: ArtRecord | null = null;
    let stray = 0;
    let raw = 0;
    let doubled = 0;
    for (const state of states) {
      for (let facing = 0; facing < UNIT_SAMPLE.facings; facing++) {
        const { rgba, box } = renderFrame(def, facing, state, UNIT_SAMPLE.frame, null);
        const stats = measurePixels({ width: box.size, height: box.size, rgba });
        if (state === AnimState.Idle && facing === 0)
          save(`units/${def.id}.png`, encodePng({ width: box.size, height: box.size, rgba }));
        stray = Math.max(stray, stats.strayShare);
        raw = Math.max(raw, stats.rawStrayShare);
        doubled = Math.max(doubled, stats.doubledShare);
        const record: ArtRecord = {
          ...stats,
          id: def.id,
          kind: ArtKind.Unit,
          file: `units/${def.id}.png`,
          worst: `${state} facing ${facing}`,
        };
        if (!worst || record.colors > worst.colors) worst = record;
      }
    }
    if (worst) records.push({ ...worst, strayShare: stray, rawStrayShare: raw, doubledShare: doubled });
  }
}

function findBrowser(): string {
  const found = EDGE_PATHS.find((p) => existsSync(p));
  if (!found) throw new Error('No Edge or Chrome found for the browser-side export');
  return found;
}

/** Async on purpose: the Vite server in this process must keep serving while the browser runs. */
function runBrowser(args: string[]): Promise<{ status: number | null; stdout: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(findBrowser(), args, { stdio: ['ignore', 'pipe', 'ignore'] });
    const chunks: Buffer[] = [];
    child.stdout.on('data', (c: Buffer) => chunks.push(c));
    child.on('error', reject);
    child.on('close', (status) => resolve({ status, stdout: Buffer.concat(chunks).toString('utf8') }));
  });
}

function kindOf(key: string): ArtKind {
  if (key.startsWith('bosses/')) return ArtKind.Boss;
  return key.endsWith('-near') ? ArtKind.BackgroundNear : ArtKind.BackgroundFar;
}

async function exportBrowserArt(records: ArtRecord[]): Promise<void> {
  const server = await createServer({ logLevel: 'error', server: { port: 0, host: '127.0.0.1' } });
  await server.listen();
  const address = server.httpServer?.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  const profile = mkdtempSync(join(tmpdir(), 'art-export-'));
  try {
    const run = await runBrowser([
      '--headless=new',
      '--disable-gpu',
      `--user-data-dir=${profile}`,
      `--virtual-time-budget=${BROWSER_BUDGET_MS}`,
      '--dump-dom',
      `http://127.0.0.1:${port}${PAGE}`,
    ]);
    const match = /<pre id="result">([\s\S]*?)<\/pre>/.exec(run.stdout);
    if (!match?.[1] || match[1] === 'pending') throw new Error(`Browser export produced no data (exit ${run.status})`);
    const images = JSON.parse(match[1]) as Record<string, string>;
    for (const [key, url] of Object.entries(images)) {
      const png = Buffer.from(url.slice(DATA_URL_HEAD.length), 'base64');
      save(`${key}.png`, png);
      records.push({
        ...measurePixels(decodePng(png)),
        id: key.split('/')[1] ?? key,
        kind: kindOf(key),
        file: `${key}.png`,
      });
    }
  } finally {
    await server.close();
    rmSync(profile, { recursive: true, force: true });
  }
}

async function main(): Promise<void> {
  rmSync(OUT, { recursive: true, force: true });
  const records: ArtRecord[] = [];
  exportUnits(records);
  await exportBrowserArt(records);
  save('stats.json', Buffer.from(JSON.stringify(records, null, 2)));
  console.log(`Exported ${records.length} assets to ${OUT}`);
}

await main();
