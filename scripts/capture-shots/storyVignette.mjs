// Screenshots the story vignette at 1280x720 and 1920x1080: typing, typed out, and a hovered choice. No dependencies (headless Chrome over CDP).
// Usage: [URL=http://localhost:5173/] [CHROME=<path>] node scripts/capture-shots/storyVignette.mjs <state.json from states.ts> <outDir>
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';

const [stateFile, outDir] = process.argv.slice(2);
if (!stateFile || !outDir) throw new Error('usage: node scripts/capture-shots/storyVignette.mjs <state.json> <outDir>');
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const GAME = process.env.URL ?? 'http://localhost:5173/';
const PORT = 9336;
const RUN_KEY = 'abyssal.run.v1';
const SIZES = (process.env.SIZES ?? '1280x720,1920x1080').split(',').map((size) => size.split('x').map(Number));
mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/* The profile lives outside the project: the dev server reloads the page when files under out/ change. */
const PROFILE = process.env.PROFILE_DIR ?? mkdtempSync(join(tmpdir(), 'abyssal-story-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=1920,1080', `--user-data-dir=${PROFILE}`,
  '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', 'about:blank'], { stdio: 'ignore' });
let targets;
for (let i = 0; i < 80 && !targets; i++) {
  await sleep(250);
  try { targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); } catch { /* Chrome still starting */ }
}
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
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
const CDP_TIMEOUT_MS = 20000;
const cdp = (method, params = {}) => new Promise((done, fail) => {
  const id = ++nextId;
  const timer = setTimeout(() => fail(new Error(`CDP ${method} timed out`)), CDP_TIMEOUT_MS);
  waiting.set(id, (msg) => { clearTimeout(timer); done(msg); });
  ws.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expression) => (await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.result?.value;
const shot = async (name) => {
  const r = await cdp('Page.captureScreenshot', { format: 'png' });
  if (!r.result) throw new Error(`screenshot ${name} failed: ${JSON.stringify(r)}`);
  writeFileSync(join(outDir, name), Buffer.from(r.result.data, 'base64'));
  console.log('saved', name);
};

const key = async (k) => {
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: k, text: k });
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: k });
};

/** Polls an expression until it is truthy (the dev server may reload while the page boots), up to a limit. */
async function waitFor(expression, limitMs) {
  for (let waited = 0; waited < limitMs; waited += 250) {
    if (await evaluate(expression)) return true;
    await sleep(250);
  }
  return false;
}

/** Waits until the typewriter has finished (the caret class is gone), up to a limit. */
async function waitTyped(limitMs) {
  for (let waited = 0; waited < limitMs; waited += 250) {
    if (await evaluate(`!document.querySelector('.story-line--typing')`)) return true;
    await sleep(250);
  }
  return false;
}

try {
  await cdp('Runtime.enable');
  await cdp('Page.enable');
  await cdp('Page.navigate', { url: GAME });
  await sleep(2500);
  await evaluate(`localStorage.setItem(${JSON.stringify(RUN_KEY)}, ${JSON.stringify(readFileSync(stateFile, 'utf8'))})`);
  for (const [width, height] of SIZES) {
    await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await cdp('Page.navigate', { url: GAME });
    await sleep(2500);
    await evaluate(`localStorage.setItem(${JSON.stringify(RUN_KEY)}, ${JSON.stringify(readFileSync(stateFile, 'utf8'))})`);
    await cdp('Page.reload');
    const booted = await waitFor(`[...document.querySelectorAll('button')].some((b) => /continue/i.test(b.textContent))`, 20000);
    console.log(width, 'booted', booted);
    let opened = false;
    for (let attempt = 0; attempt < 3 && !opened; attempt++) {
      await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find((b) => /continue/i.test(b.textContent)); b?.click(); return !!b; })()`);
      opened = await waitFor(`!!document.querySelector('.story-vignette')`, 8000);
    }
    console.log(width, 'story open', opened);
    await sleep(700);
    await shot(`${width}-typing.png`);
    console.log(width, 'typed', await waitTyped(15000));
    await sleep(400);
    await shot(`${width}-done.png`);
    const plate = await evaluate(`document.querySelector('.story-plate')?.src ?? ''`);
    if (plate.startsWith('data:image/png;base64,')) writeFileSync(join(outDir, `${width}-plate.png`), Buffer.from(plate.split(',')[1], 'base64'));
    const point = await evaluate(`(() => { const r = document.querySelector('.story-choice:not(.story-choice--locked)')?.getBoundingClientRect(); return r ? [r.left + r.width / 2, r.top + r.height / 2] : null; })()`);
    if (point) {
      await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: point[0], y: point[1] });
      await sleep(500);
      await shot(`${width}-hover.png`);
    }
    await key('1');
    await sleep(300);
    console.log(width, 'locked key 1 keeps scene', await evaluate(`!!document.querySelector('.story-vignette')`));
    await key('2');
    console.log(width, 'key 2 picks and closes', await waitFor(`!document.querySelector('.story-vignette')`, 5000));
  }
  console.log('page errors', JSON.stringify(errors));
} finally {
  ws.close();
  chrome.kill();
}
