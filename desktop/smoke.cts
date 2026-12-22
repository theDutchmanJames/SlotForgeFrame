'use strict';
// Start-up test: opens the built desktop app, waits for the first build and
// checks what the page shows. Run: npm run test:desktop (after npm run build).
const { spawnSync }: typeof import('node:child_process') = require('node:child_process');
const fs: typeof import('node:fs') = require('node:fs');
const os: typeof import('node:os') = require('node:os');
const path: typeof import('node:path') = require('node:path');

const root = path.resolve(__dirname, '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'slotforge-frame-smoke-'));
// The test's own folder goes when the test ends, also when it fails. Windows can hold a file for a moment after the app closes.
process.on('exit', () => {
  try {
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });
  } catch (e) {
    console.warn(`The test folder could not be removed: ${tmp} (${(e as Error).message})`);
  }
});
const report = path.join(tmp, 'report.json');
// SLOTFORGE_APP names a packaged copy to test in place of the code in this folder.
// SLOTFORGE_ELECTRON_ARGS adds Chromium switches, such as software WebGL on a CI machine.
const packaged = process.env.SLOTFORGE_APP || '';
const extra = (process.env.SLOTFORGE_ELECTRON_ARGS || '').split(/\s+/).filter(Boolean);

// require('electron') outside Electron is the path of its executable.
const electron: string = require('electron');
const run = spawnSync(packaged || electron, [...extra, ...(packaged ? [] : [root]), `--portable-data-dir=${tmp}`], {
  env: { ...process.env, SLOTFORGE_DESKTOP_SMOKE: report },
  timeout: 90_000,
  stdio: 'inherit',
});
// The report the app wrote: checked below, field by field.
let data: any = null;
try {
  data = JSON.parse(fs.readFileSync(report, 'utf8'));
} catch {}

const problems: string[] = [];
// The desktop app ships dist/index.html and nothing else of the page.
const loose = packaged ? [] : fs.readdirSync(path.join(root, 'dist')).filter((f) => f !== 'index.html' && f !== 'desktop');
if (loose.length) problems.push('The build left files beside the page, which the app would miss: ' + loose.join(', '));
if (!data) problems.push(`No report was written (exit code ${run.status}).`);
else {
  if (data.failed) problems.push(data.message);
  const p = data.page ?? {};
  if (p.brand !== 'SlotForge Frame') problems.push('The brand is missing.');
  if (p.menus !== 10) problems.push(`Expected 10 menus, saw ${p.menus}.`);
  if (!(p.pictures?.length >= 2) || p.pictures.includes(false)) problems.push('A picture (the app icon or the SlotForge mark) did not load: ' + JSON.stringify(p.pictures));
  if (!p.engine) problems.push('The geometry engine did not start.');
  if (!p.built) problems.push('The first design was not built' + (p.error ? ': ' + p.error : '.'));
  if (!(p.triangles > 300)) problems.push('The chassis has too few triangles.');
  if (!p.plate) problems.push('The top view shows no plate.');
  if (!p.desktop) problems.push('The desktop bridge is missing.');
  if (!p.library) problems.push('The library file could not be opened.');
  if (!p.home) problems.push('Home is missing.');
  if (!p.designs) problems.push('Your designs could not be read.');
  if (!p.updates) problems.push('The update check is missing.');
  if (!p.settings) problems.push('The Settings button is missing.');
  if (!String(data.profile || '').startsWith(tmp)) problems.push('The app did not keep its data in the given folder: ' + data.profile);
  if (!!packaged !== !!data.packaged) problems.push(packaged ? 'This is not a packaged copy.' : 'A packaged copy was started.');
  if (data.errors?.length) problems.push('Console errors: ' + data.errors.join(' | '));
  // The app is started with the shell's windows and dialogs stubbed (desktop/main.cts); none should be asked for.
  if (!Array.isArray(data.asked)) problems.push('The app did not say whether it asked for a browser, folder or dialog window.');
  else if (data.asked.length) problems.push('The app asked for: ' + data.asked.join(' | '));
}
if (problems.length) {
  console.error('Desktop start-up test FAILED:\n- ' + problems.join('\n- '));
  process.exit(1);
}
console.log(`Desktop start-up test passed${packaged ? ' (packaged copy)' : ''}: v${data.version}, ${data.page.triangles} chassis triangles.`);
