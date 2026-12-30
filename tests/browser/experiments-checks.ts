import type { App, BrowserCheck } from './app.ts';
import type { BodyMountsParams } from '../../src/model.ts';

const faults = async (app: App) => (await app.notes()).filter((n) => !n.ok && !/test-fit/.test(n.title)).map((n) => n.title);
const posts = async (app: App) => ((await app.feature('bodyMounts'))!.params as BodyMountsParams).posts.map((q) => q.side);

export const experimentsChecks: BrowserCheck[] = [
  ['experiments: a moving centre, its slider, its files and undo', async (app) => {
    const { page } = app, assert: App['assert'] = app.assert;
    await app.fresh();
    const before = await posts(app);
    await app.tool('experiments', 'centre');
    await page.click('#panel [data-do=centre][data-v=across]');
    await app.idle();
    assert.deepEqual(await faults(app), []);
    assert.ok((await posts(app)).every((y) => y > 8), 'the mounts moved to the sides');
    const drawn = () => page.locator('#centrebox').innerHTML(), level = await drawn();
    await page.locator('#panel [data-exp=pos]').fill('-1');
    assert.notEqual(await drawn(), level);
    assert.match(await page.locator('#centrebox text').innerText().catch(() => page.locator('#centrebox text').textContent().then(String)), /3(\.0)? mm down/);
    await app.set('cDrop', 2);
    await app.idle();
    const files = await app.downloads(async () => { await page.click('[data-act=pop][data-pop=export]'); await page.click('[data-act=export][data-what=chassis]'); }, 3);
    assert.deepEqual(files.map((f) => f.name.replace(/^.* (chassis|moving centre|lock block)\.stl$/, '$1')).sort(), ['chassis', 'lock block', 'moving centre']);
    // What is in its way is said, with the way back.
    await app.tool('experiments', 'centre');
    await page.click('#panel [data-do=centre][data-v=twist]');
    await app.idle();
    assert.deepEqual(await faults(app), []);
    await page.click('#panel [data-do=centre][data-v=off]');
    await app.idle();
    for (let i = 0; i < 4; i++) { await page.click('[data-act=undo]'); await app.idle(); }
    assert.equal((await app.feature('centre'))!.enabled, false);
    assert.deepEqual(await posts(app), before);
  }],
  ['experiments: the flex test, its picture, comparing, and your own plastic', async (app) => {
    const { page } = app, assert: App['assert'] = app.assert;
    await app.fresh();
    const twist = async () => { await page.waitForFunction(() => /Higher is stiffer/.test(document.querySelector('#flexres')?.textContent ?? ''), null, { timeout: 60000 }); return parseFloat(await page.locator('#flexres .flexnums b').first().innerText()); };
    await app.tool('experiments', 'flex');
    const frame = await twist();
    assert.ok(frame > 4 && frame < 12, String(frame));
    assert.equal(await page.locator('#view image, svg image').count(), 1, 'the colours lie over the top view');
    await page.click('#panel [data-do=keep]');
    await app.tool('fill', 'fill');
    assert.equal(await page.locator('svg image').count(), 0, 'and go with the tool');
    await page.click('#panel [data-act=arlayout][data-v=closed]');
    await app.idle();
    await app.tool('experiments', 'flex');
    const closed = await twist();
    assert.ok(closed > 3 * frame, `${closed} against ${frame}`);
    assert.match(await page.locator('#flexres').innerText(), /% stiffer/);
    await app.unfold();
    await page.fill('#panel [data-exp=sag]', '4');
    await page.keyboard.press('Tab');
    await page.click('#panel [data-do=useown]');
    const own = await twist();
    assert.ok(own < closed * 0.8, 'a softer plastic');
    const [file] = await app.downloads(() => page.click('#panel [data-do=strip]'));
    assert.match(file.name, /flex test strip\.stl$/);
    await page.click('#panel [data-do=usual]');
    await page.click('#panel [data-do=unkeep]');
  }],
  ['experiments: the sprung pod and the shock absorbers', async (app) => {
    const { page } = app, assert: App['assert'] = app.assert;
    await app.fresh();
    await app.tool('experiments', 'springs');
    for (const kind of ['coil', 'magnet', 'strip', 'coil']) {
      await page.click(`#panel [data-do=springs][data-v=${kind}]`);
      await app.idle();
      assert.deepEqual(await faults(app), [], kind);
      const rest = await page.locator('#springbox').innerHTML();
      await page.locator('#panel [data-exp=lift]').fill('1');
      assert.notEqual(await page.locator('#springbox').innerHTML(), rest);
    }
    await app.set('spLoad', 300);
    await app.idle();
    assert.doesNotMatch(await page.locator('button[title^="Final check"]').first().innerText(), /Ready to print/);
    await page.click('[data-act=undo]');
    await app.idle();
    // Shock absorbers, from the front axle's own page and back in the menu.
    await app.tool('features', 'frontAxle');
    await page.click('#panel [data-act=tile][data-v=shock]');
    await app.idle();
    assert.deepEqual(await faults(app), []);
    await page.click('#panel [data-act=shocksopen]');
    await page.locator('#panel [data-exp=sink]').fill('1');
    assert.match(String(await page.locator('#shockbox text').textContent()), /0\.8 mm up/);
    const files = await app.downloads(async () => { await page.click('[data-act=pop][data-pop=export]'); await page.click('[data-act=export][data-what=chassis]'); }, 4);
    assert.deepEqual(files.map((f) => f.name.replace(/^.* (chassis|pod sleeves|shock caps|shock saddles)\.stl$/, '$1')).sort(), ['chassis', 'pod sleeves', 'shock caps', 'shock saddles']);
    await page.click('#panel [data-do=shocks][data-v=off]');
    await app.idle();
    assert.equal((await app.feature('frontAxle'))!.params.mount, 'bracket');
    assert.deepEqual(await faults(app), []);
  }],
  ['experiments: lighten it, from comparing plates to a lighter chassis', async (app) => {
    const { page } = app, assert: App['assert'] = app.assert;
    await app.fresh();
    await app.tool('experiments', 'lighten');
    await page.click('#panel [data-do=compare]');
    await page.waitForFunction(() => /Compare again/.test(document.querySelector('#panel')?.textContent ?? ''), null, { timeout: 120000 });
    assert.equal(await page.locator('.lighttab tr').count(), 6);
    assert.equal(await page.locator('.lightchart circle').count(), 5);
    await page.click('#panel [data-do=opencells]');
    await page.waitForFunction(() => /Do it again/.test(document.querySelector('#panel')?.textContent ?? ''), null, { timeout: 120000 });
    assert.match(await page.locator('#lightnow').innerText(), /\((0|-\d+) %\)/, 'not heavier than it was');
    const said = () => page.locator('#lightnow').innerText(), at = await said();
    await page.locator('#panel [data-exp=lightstep]').fill('2');
    assert.notEqual(await said(), at);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/lighten.png` });
    await page.click('#panel [data-do=useplate]');
    await app.idle();
    assert.deepEqual(await faults(app), []);
    const areas = (await app.feature('fill'))!.params.areas!;
    assert.ok(areas.areas.some((a) => Object.values(a.cells).includes(0) && Object.values(a.cells).includes(1)));
    await page.click('[data-act=undo]');
    await app.idle();
    assert.equal((await app.feature('fill'))!.params.areas, null);
  }],
  ['experiments: steering, and a loose body', async (app) => {
    const { page } = app, assert: App['assert'] = app.assert;
    await app.fresh();
    await app.tool('experiments', 'steer');
    await page.click('#panel [data-do=steer][data-v=on]');
    await app.idle();
    assert.deepEqual(await faults(app), []);
    const box = () => page.locator('#steerbox').innerHTML(), straight = await box();
    await page.locator('#panel [data-exp=turn]').fill('0.8');
    assert.notEqual(await box(), straight);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/steer.png` });
    const files = await app.downloads(async () => { await page.click('[data-act=pop][data-pop=export]'); await page.click('[data-act=export][data-what=chassis]'); }, 2);
    assert.ok(files.some((f) => /steering knuckles\.stl$/.test(f.name)));
    await page.click('#panel [data-do=steer][data-v=off]');
    await app.idle();
    assert.equal((await app.feature('frontAxle'))!.params.mount, 'bracket');
    await app.tool('features', 'bodyMounts');
    await app.unfold();
    await page.locator('#panel [data-path$=".loose"]').check();
    await app.idle();
    assert.deepEqual(await faults(app), []);
    const p = (await app.feature('bodyMounts'))!.params;
    assert.ok(p.loose && p.padD >= 7.2);
    assert.equal(await page.locator('#panel [data-path$=".floatBy"]').count(), 1);
  }],
];
