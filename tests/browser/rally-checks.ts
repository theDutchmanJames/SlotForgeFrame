import type { App, BrowserCheck } from './app.ts';
import type { GuideParams, BodyMountsParams } from '../../src/model.ts';

const params = async <T>(app: App, type: string) => (await app.feature(type as 'guide'))!.params as unknown as T;
const faults = async (app: App) => (await app.notes()).filter((n) => !n.ok && !/test-fit/.test(n.title)).map((n) => n.title);

export const rallyChecks: BrowserCheck[] = [
  ['rally: a raid start on Home, its height, its guide and its spine', async (app) => {
    const { page } = app, assert: App['assert'] = app.assert;
    await app.fresh();
    await page.click('[data-act=home]');
    await page.click('[data-act=homepick][data-scale=r32t]');
    await page.click('.rallypick [data-scale=r32r]');
    app.answer(true);
    await page.click('[data-act=homenew]');
    await app.idle();
    assert.deepEqual(await faults(app), []);
    assert.equal((await app.design()).car.clearance, 5);
    // The height: a typed number, then a drag of the chassis in the drawing; the guide's spacer follows.
    await app.tool('car', 'wheels');
    await page.fill('#panel input[type=range] ~ .num input[data-ride=cl]', '4');
    await page.keyboard.press('Tab');
    await app.idle();
    assert.equal((await app.design()).car.clearance, 4);
    assert.equal((await params<GuideParams>(app, 'guide')).spacerH, 2.5);
    assert.equal((await params<BodyMountsParams>(app, 'bodyMounts')).height, 5, 'the body stays');
    await page.locator('#panel .ridesvg').scrollIntoViewIfNeeded();
    const box = (await page.locator('#panel [data-ridedrag] .rplate').boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.55, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.55, box.y + box.height / 2 - 4, { steps: 4 });
    await page.mouse.up();
    await app.idle();
    assert.ok((await app.design()).car.clearance > 5, 'dragged up');
    assert.deepEqual(await faults(app), []);
    await page.click('[data-act=undo]');
    await app.idle();
    assert.equal((await app.design()).car.clearance, 4);
    // Without the rest: the height alone changes, and the number typed is kept.
    await page.locator('#panel input[data-ride=follow]').uncheck();
    await page.fill('#panel input[type=range] ~ .num input[data-ride=cl]', '7');
    await page.keyboard.press('Tab');
    await app.idle();
    assert.equal((await params<GuideParams>(app, 'guide')).spacerH, 2.5);
    await app.tool('features', 'guide');
    await page.click('#panel [data-act=spacerfit]');
    await app.idle();
    assert.equal((await params<GuideParams>(app, 'guide')).spacerH, 5.5);
    await page.click('#panel [data-act=ridepose][data-v=hang]');
    assert.equal(await page.locator('#panel [data-act=ridepose][data-v=hang]').getAttribute('aria-pressed'), 'true');
    // The spine's own box, and the layout tile.
    await app.tool('fill', 'fill');
    await page.fill('#panel input[data-spine=w]', '26');
    await page.keyboard.press('Tab');
    await app.idle();
    assert.equal(await page.inputValue('#panel input[data-spine=w]'), '26');
    await page.click('#panel [data-act=arlayout][data-v=closed]');
    await app.idle();
    assert.equal(await page.locator('#panel input[data-spine=w]').count(), 0);
    await page.click('#panel [data-act=arlayout][data-v=spine]');
    await app.idle();
    assert.equal(await page.locator('#panel input[data-spine=w]').count(), 1);
  }],
  ['the guide recess and the fix for each group of holes: fit, drawings, own, none, undo', async (app) => {
    const { page } = app, assert: App['assert'] = app.assert;
    await app.fresh();
    await app.tool('car', 'wheels');
    await app.unfold();
    await app.set('car.clearance', '0.75');
    await app.idle();
    const said = async () => { await page.click('#chk'); return page.locator('#panel').innerText(); };
    assert.match(await said(), /The guide lifts the nose 0\.8 mm/);
    await app.tool('features', 'guide');
    await app.unfold();
    await page.click('#panel [data-act=recessfit]');
    await app.idle();
    assert.equal((await params<GuideParams>(app, 'guide')).recDeep, 1.1);
    assert.equal(await page.locator('.recring').count(), 1);
    assert.ok(await page.locator('.ridesvg .rrecess').count());
    const after = await said();
    assert.doesNotMatch(after, /The guide lifts the nose/);
    assert.match(after, /The guide turns in a recess 1\.1 mm deep/);
    await app.tool('print', 'printer');
    await app.unfold();
    await page.click('#panel [data-act=fixway][data-g=axle][data-v=none]');
    await page.click('#panel [data-act=fixway][data-g=body][data-v=own]');
    await app.set('printer.fixes.body', '0.4');
    await app.idle();
    assert.deepEqual((await app.design()).printer.fixes, { axle: 0, body: 0.4 });
    assert.match(await page.locator('#panel .fixrow').nth(0).innerText(), /2\.5 mm → 2\.9 mm/);
    assert.match(await page.locator('#panel .fixrow').nth(2).innerText(), /1\.6 mm → 1\.6 mm/);
    await page.click('#panel [data-act=fixway][data-g=axle][data-v=printer]');
    await app.idle();
    assert.match(await page.locator('#panel .fixrow').nth(2).innerText(), /1\.6 mm → 1\.8 mm/);
  }],
];
