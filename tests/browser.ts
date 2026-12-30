// End-to-end test of the built app (dist/index.html) in a real browser, with a clean profile and no network.
// Build first (npm run build). To choose another Chromium browser, set SLOTFORGE_BROWSER.
// Run one check by name: node tests/browser.ts "undo"
import assert from 'node:assert/strict';
import { existsSync, rmSync } from 'node:fs';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type BrowserContext, type Download } from 'playwright-core';
import type { Check, Feature } from '../src/model.ts';
import type { App, SavedFile } from './browser/app.ts';
import { checks } from './browser/checks.ts';
import { editorChecks } from './browser/editor-checks.ts';
import { areaChecks } from './browser/areas-checks.ts';
import { carreraChecks } from './browser/carrera-checks.ts';
import { rallyChecks } from './browser/rally-checks.ts';
import { experimentsChecks } from './browser/experiments-checks.ts';
import { raidChecks } from './browser/raid-checks.ts';

const artifact = new URL('../dist/index.html', import.meta.url);
if (!existsSync(artifact)) throw Error('Build the app with npm run build before running the browser test.');

const browserPaths: Partial<Record<NodeJS.Platform, string[]>> = {
  win32: [
    join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Microsoft/Edge/Application/msedge.exe'),
    join(process.env.ProgramFiles || 'C:\\Program Files', 'Google/Chrome/Application/chrome.exe'),
  ],
  darwin: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'],
  linux: ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'],
};
const executablePath = process.env.SLOTFORGE_BROWSER || [...(browserPaths[process.platform] || []), chromium.executablePath()].find((p) => existsSync(p));
if (!executablePath) throw Error('Install a Chromium browser (Edge or Chrome), or set SLOTFORGE_BROWSER to its executable.');

const testDir = await mkdtemp(join(tmpdir(), 'slotforge-frame-ui-'));
// The test's own folder goes when the test ends, also when it fails. Windows can hold a file for a moment after the browser closes.
function remove(folder: string) {
  try {
    rmSync(folder, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });
  } catch (e) {
    console.warn(`This test folder could not be removed: ${folder} (${(e as Error).message})`);
  }
}
process.on('exit', () => remove(testDir));
// Pictures of failed checks. They stay until the next run.
const failures = fileURLToPath(new URL('../test-results/', import.meta.url));
if (!/^[2-9]\//.test(process.argv[2] ?? '')) remove(failures);
// A part of a check's name runs those checks; 2/3 runs the second of three parts, to run the parts side by side.
const part = /^(\d+)\/(\d+)$/.exec(process.argv[2] ?? ''), only = part ? undefined : process.argv[2]?.toLowerCase();
let at = 0;
let context: BrowserContext | undefined, failed = 0, ran = 0;
try {
  context = await chromium.launchPersistentContext(join(testDir, 'profile'), {
    executablePath,
    downloadsPath: join(testDir, 'downloads'),
    headless: true,
    // Software rendering: the 3D view must work on a machine without a graphics card too.
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    viewport: { width: 1600, height: 900 },
    offline: true,
    acceptDownloads: true,
  });
  const page = context.pages()[0] || (await context.newPage());
  page.setDefaultTimeout(15000);
  const pageErrors: string[] = [], consoleErrors: string[] = [], externalRequests: string[] = [], dialogs: string[] = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  context.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  context.on('request', (r) => { if (/^(https?|wss?):/.test(r.url())) externalRequests.push(r.url()); });
  // Yes / No questions (window.confirm): answered with what the check asked for, "yes" unless told otherwise.
  let answer = true;
  page.on('dialog', (d) => { dialogs.push(d.message()); (answer ? d.accept() : d.dismiss()).catch(() => {}); });

  // ---- what every check gets
  const app: App = {
    page,
    testDir,
    dialogs,
    answer: (yes: boolean) => { answer = yes; },
    // Waits until the design on screen has been built.
    idle: () => page.waitForFunction(() => { const s = window.slotforgeFrame?.state; return !!s && !!s.built && !s.busy; }, null, { timeout: 60000 }),
    // A clean start: nothing kept from an earlier check.
    async fresh() {
      answer = true;
      dialogs.length = 0;
      await page.goto(artifact.href);
      // Most checks work in a design: start on it rather than on Home (the Home check says otherwise).
      await page.evaluate(() => { localStorage.clear(); localStorage.setItem('slotforge-frame.startOn', 'last'); });
      await page.goto(artifact.href);
      await app.idle();
    },
    // (Playwright's own types unwrap handles in the argument; the checks pass plain values.)
    state: <R, A>(fn: (arg: A) => R | Promise<R>, arg?: A) => page.evaluate(fn as (arg: unknown) => R | Promise<R>, arg),
    design: () => page.evaluate(() => JSON.parse(JSON.stringify(window.slotforgeFrame.state.design))),
    feature: (type) => page.evaluate((t) => { const d = window.slotforgeFrame.state.design; return JSON.parse(JSON.stringify([...d.chassis.features, ...d.pod.features].find((f: Feature) => f.type === t) ?? null)); }, type),
    features: (type) => page.evaluate((t) => JSON.parse(JSON.stringify(window.slotforgeFrame.state.design.chassis.features.filter((f: Feature) => f.type === t))), type),
    notes: () => page.evaluate(() => (window.slotforgeFrame.state.built?.notes ?? []).map((n: Check) => ({ ok: n.ok, title: n.title }))),
    async tool(menu, tool) {
      // A new design opens in the guided setup: the menus are in Free editing.
      if (await page.locator('#app.guided').count()) await page.click('#menus [data-act=gmode][data-v=off]');
      await page.click(`#menus [data-act=menu][data-menu="${menu}"]`);
      if (tool) await page.click(`#sub [data-act=tool][data-tool="${tool}"]`);
      await app.unfold();
    },
    // Opens every folded section of the panel (they stay open while the app runs).
    unfold: () => page.evaluate(() => document.querySelectorAll('#panel .sec:not(.open) [data-act=sec]:not(:disabled)').forEach((b) => (b as HTMLElement).click())),
    // A field of the open panel, by the end of its path (for example "thickness" or "car.wheelbase").
    field: (ending) => page.locator(`#panel [data-path$="${ending}"]`).first(),
    // Types a value into a field and leaves it with Enter.
    async set(ending, value) {
      await app.unfold();
      const f = app.field(ending);
      await f.fill(String(value));
      await f.press('Enter');
      await app.idle();
    },
    // Clicks something that saves a file, and returns the files that came out.
    async downloads(action, count = 1) {
      const got: Download[] = [];
      const onDownload = (d: Download) => got.push(d);
      page.on('download', onDownload);
      await action();
      const until = Date.now() + 15000;
      while (got.length < count && Date.now() < until) await page.waitForTimeout(50);
      await page.waitForTimeout(150); // an extra file would be a bug; give it a moment to show up
      page.off('download', onDownload);
      return Promise.all(got.map(async (d): Promise<SavedFile> => ({ name: d.suggestedFilename(), bytes: await readFile(await d.path()) })));
    },
    toasts: () => page.evaluate(() => [...document.querySelectorAll('#toasts .toast')].map((t) => t.textContent as string)),
    async tempFile(name, bytes) {
      const path = join(testDir, name);
      await writeFile(path, bytes);
      return path;
    },
    assert,
  };

  for (const [name, check] of [...checks,...editorChecks, ...areaChecks, ...carreraChecks, ...rallyChecks, ...experimentsChecks, ...raidChecks]) {
    if (only && !name.toLowerCase().includes(only)) continue;
    if (part && at++ % +part[2] !== +part[1] - 1) continue;
    ran++;
    const before = [pageErrors.length, consoleErrors.length];
    const started = Date.now();
    try {
      await app.fresh();
      await check(app);
      assert.deepEqual(pageErrors.slice(before[0]), [], 'the page threw no errors');
      assert.deepEqual(consoleErrors.slice(before[1]), [], 'the console shows no errors');
      console.log(`✔ ${name} (${Date.now() - started} ms)`);
    } catch (e) {
      failed++;
      console.log(`✖ ${name}\n    ${String((e as Error).message).split('\n').join('\n    ')}`);
      await page.screenshot({ path: join(failures, `browser-test-failure-${failed}.png`) }).catch(() => {});
    }
  }
  assert.deepEqual(externalRequests, [], 'the app asked for nothing over the network');
} finally {
  await context?.close().catch(() => {});
}
console.log(`\n${ran - failed} of ${ran} browser checks passed.`);
if (failed || !ran) process.exit(1);
