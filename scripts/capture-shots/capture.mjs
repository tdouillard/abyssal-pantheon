// Drives the running dev server with playwright-core and saves review screenshots to docs/screenshots/.
// Usage: PW=<path to playwright-core> STATES=<dir from states.ts> [URL=http://localhost:5173] node scripts/capture-shots/capture.mjs
import { readFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW);
const URL = process.env.URL ?? 'http://localhost:5173/';
const STATES = process.env.STATES;
const OUT = 'docs/screenshots';
const RUN_KEY = 'abyssal.run.v1';
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: process.env.BROWSER, headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];

async function open(stateName) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${stateName}: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && errors.push(`${stateName}: ${m.text()}`));
  if (stateName) {
    const json = readFileSync(join(STATES, `${stateName}.json`), 'utf8');
    await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [RUN_KEY, json]);
  }
  await page.goto(URL);
  await page.waitForTimeout(1500);
  return page;
}

const shot = (page, name) => page.screenshot({ path: join(OUT, `${name}.png`) });
const fight = async (page) => {
  await page.getByRole('button', { name: /continue/i }).click();
  await page.mouse.move(1150, 330);
  await page.waitForTimeout(1500);
};

// 1. mid-battle
let page = await open('battle');
await fight(page);
await shot(page, 'battle-plan');
await page.keyboard.press(' ');
await page.waitForTimeout(2500);
await shot(page, 'battle-mid');
await page.waitForTimeout(2500);
await shot(page, 'battle-late');
await page.context().close();

// 2. bosses
for (const [i, name] of ['kraken', 'jormungandr', 'quetzalcoatl'].entries()) {
  page = await open(`boss${i}`);
  await fight(page);
  await shot(page, `boss-${name}-plan`);
  await page.keyboard.press(' ');
  await page.waitForTimeout(5000);
  await shot(page, `boss-${name}-fight`);
  await page.context().close();
}

// 3. story scene
page = await open('wick');
await fight(page);
await page.waitForTimeout(500);
await shot(page, 'story-typing');
await page.waitForTimeout(6000);
await page.keyboard.press('ArrowDown');
await page.keyboard.press('ArrowRight');
await shot(page, 'story-choices');
await page.keyboard.press('l');
await page.waitForTimeout(500);
await shot(page, 'story-backlog');
await page.keyboard.press('Escape');

// 4. recap: abandon the run from the menu
await page.context().close();
page = await open('recap');
await fight(page);
await page.keyboard.press('Escape');
await page.waitForTimeout(500);
await shot(page, 'game-menu');
await page.getByRole('button', { name: /abandon|give up|end run|retreat/i }).first().click();
await page.waitForTimeout(1000);
await shot(page, 'end-screen');
await page.getByRole('button', { name: /voyage/i }).click();
await page.waitForTimeout(800);
await shot(page, 'voyage-recap');
await page.context().close();

// 5. settings
page = await open(null);
await page.getByRole('button', { name: /settings/i }).click();
await page.waitForTimeout(800);
await shot(page, 'settings');

console.log(errors.length ? `console errors:\n${[...new Set(errors)].join('\n')}` : 'no console errors');
await browser.close();
