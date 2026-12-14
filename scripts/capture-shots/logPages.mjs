// Opens the captain's log on a saved voyage and turns through its pages (current, chronicle, past days) with the keys.
// Usage: [URL=http://localhost:5173/] [CDP_PORT=9335] [SLOW=1] node scripts/capture-shots/logPages.mjs <state.json from states.ts> <outDir>
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const [stateFile, outDir] = process.argv.slice(2);
if (!stateFile || !outDir) throw new Error('usage: node scripts/capture-shots/logPages.mjs <state.json> <outDir>');
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const GAME = process.env.URL ?? 'http://localhost:5173/';
const PORT = Number(process.env.CDP_PORT ?? 9336);
const RUN_KEY = 'abyssal.run.v1';
const WIDTH = 1280;
const HEIGHT = 720;
const PAGE_TURNS = Number(process.env.TURNS ?? 3);
const SLOW = Number(process.env.SLOW ?? 1);
const sleep = (ms) => new Promise((done) => setTimeout(done, ms * SLOW));
mkdirSync(outDir, { recursive: true });

const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--window-size=${WIDTH},${HEIGHT}`, `--user-data-dir=${join(tmpdir(), `logpages-profile-${PORT}`)}`,
  '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', 'about:blank'], { stdio: 'ignore' });
let targets;
for (let i = 0; i < 80 && !targets; i++) {
  await sleep(250);
  try { targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); } catch { /* Chrome still starting */ }
}
const ws = new WebSocket(targets.find((t) => t.type === 'page' && t.url === 'about:blank').webSocketDebuggerUrl);
await new Promise((done) => ws.addEventListener('open', done));
let nextId = 0;
const waiting = new Map();
const errors = [];
ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && waiting.has(msg.id)) { waiting.get(msg.id)(msg); waiting.delete(msg.id); }
  if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.exception?.description ?? 'exception');
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') errors.push(msg.params.args.map((a) => a.value ?? a.description).join(' '));
});
const cdp = (method, params = {}) => new Promise((done) => { const id = ++nextId; waiting.set(id, done); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => (await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.result?.value;
const shot = async (name) => { const r = await cdp('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(outDir, name), Buffer.from(r.result.data, 'base64')); console.log('saved', name); };
const key = async (k) => { await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: k, text: k.length === 1 ? k : undefined }); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: k }); };

// The title screen is still changing, so match any leaf element whose text is "Continue Run" and click its button.
const CLICK_CONTINUE = `(() => {
  const leaf = [...document.querySelectorAll('*')].find((el) => el.childElementCount === 0 && /^continue run$/i.test(el.textContent.trim()));
  (leaf?.closest('button, [role=button]') ?? leaf)?.click();
  return !!leaf;
})()`;

try {
  await cdp('Runtime.enable');
  await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.navigate', { url: GAME });
  await sleep(2500);
  await evaluate(`localStorage.setItem(${JSON.stringify(RUN_KEY)}, ${JSON.stringify(readFileSync(stateFile, 'utf8'))})`);
  await cdp('Page.reload');
  await sleep(3000);
  let clicked = false;
  for (let attempt = 0; attempt < 10 && !clicked; attempt++) { clicked = await evaluate(CLICK_CONTINUE); if (!clicked) await sleep(500); }
  console.log('continue', clicked);
  await sleep(2000);
  await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 5, y: 5 });
  await key('j'); await sleep(900); await shot('page-0-current.png');
  for (let turn = 1; turn <= PAGE_TURNS; turn++) {
    await key('ArrowLeft'); await sleep(700);
    console.log('page', await evaluate(`document.querySelector('.log-nav__page')?.textContent ?? 'no nav'`));
    await shot(`page-${turn}-older.png`);
  }
  await key('ArrowRight'); await sleep(700);
  await shot('page-back-newer.png');
  console.log('page errors', JSON.stringify(errors));
} finally {
  ws.close();
  chrome.kill();
}
