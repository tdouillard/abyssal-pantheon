// Shared headless-browser runner for the art export scripts (Edge or Chrome dumps a Vite-served page's DOM).
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';

const BROWSER_PATHS = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
];
export const DATA_URL_HEAD = 'data:image/png;base64,';

/** The first installed Edge or Chrome. */
export function findBrowser(): string {
  const found = BROWSER_PATHS.find((p) => existsSync(p));
  if (!found) throw new Error('No Edge or Chrome found for the browser-side export');
  return found;
}

/** Async on purpose: the Vite server in this process must keep serving while the browser runs. */
export function runBrowser(args: string[]): Promise<{ status: number | null; stdout: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(findBrowser(), args, { stdio: ['ignore', 'pipe', 'ignore'] });
    const chunks: Buffer[] = [];
    child.stdout.on('data', (c: Buffer) => chunks.push(c));
    child.on('error', reject);
    child.on('close', (status) => resolve({ status, stdout: Buffer.concat(chunks).toString('utf8') }));
  });
}
