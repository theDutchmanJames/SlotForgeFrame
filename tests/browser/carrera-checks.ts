// A Carrera 1:24 chassis by hand in the app: the start on Home, the new parts' panels, dragging the hinge, and what is exported.
import type { App, BrowserCheck } from './app.ts';
import type { ChipParams, GuideParams, UprightsParams, FrontAxleParams, PodMountsParams } from '../../src/model.ts';

const shot = async (app: App, name: string) => { if (process.env.CARRERA_SHOTS) await app.page.screenshot({ path: `${process.env.CARRERA_SHOTS}/${name}.png` }); };
const params = async <T>(app: App, type: string) => (await app.feature(type as 'guide'))!.params as unknown as T;
const faults = async (app: App) => (await app.notes()).filter((n) => !n.ok && !/test-fit/.test(n.title)).map((n) => n.title);
const start = async (app: App) => {
  await app.page.click('[data-act=home]');
  await app.page.click('[data-act=homepick][data-scale=c124]');
  await shot(app, 'home');
  app.answer(true);
  await app.page.click('[data-act=homenew]');
  await app.idle();
};

export const carreraChecks: BrowserCheck[] = [
  ['carrera: the start on Home, the hinged arm, the decoder and the loose bars', async (app) => {
    const { page } = app, assert: App['assert'] = app.assert;
    await start(app);
    assert.equal((await app.design()).drivetrain.motor, 'cr85426');
    assert.deepEqual(await faults(app), []);
    await shot(app, '3d');
    // The arm: drag its hinge in the top view, and its settings.
    await app.tool('features', 'guide');
    await page.click('[data-act=view][data-view="top"]');
    await app.unfold();
    await shot(app, 'guide');
    const h = (await page.locator('[data-drag=hinge]').boundingBox())!, was = (await params<GuideParams>(app, 'guide')).hingeL;
    await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2); await page.mouse.down(); await page.mouse.move(h.x + 30, h.y, { steps: 4 }); await page.mouse.up();
    await app.idle();
    assert.ok((await params<GuideParams>(app, 'guide')).hingeL > was + 1, 'the hinge moved back');
    await page.click('#panel [data-act=carreraarm]');
    await app.idle();
    assert.equal((await params<GuideParams>(app, 'guide')).hingeL, 48);
    await app.set('.hingeT', 9);
    await app.idle();
    assert.ok((await faults(app)).some((t) => /guide arm runs into/.test(t)));
    await page.click('[data-act=undo]');
    await page.click('#panel [data-act=setseg][data-v=coil], #panel [data-v=coil]');
    await app.idle();
    assert.equal((await params<GuideParams>(app, 'guide')).press, 'coil');
    await page.click('#panel [data-v=leaf]');
    // The decoder.
    await app.tool('features', 'chip');
    await app.unfold();
    await shot(app, 'chip');
    await app.set('.postH', 9);
    await page.click('#panel [data-act=carrerachip]');
    await app.idle();
    assert.deepEqual([(await params<ChipParams>(app, 'chip')).postH, (await params<ChipParams>(app, 'chip')).width], [6.5, 42]);
    // The front axle's bar, and the rear one.
    await app.tool('features', 'frontAxle');
    await app.unfold();
    await app.set('.capTravel', 2);
    await app.set('.capSpring', 4);
    await app.idle();
    await shot(app, 'front');
    assert.equal((await params<FrontAxleParams>(app, 'frontAxle')).capSpring, 4);
    await app.tool('pod', 'uprights');
    await app.unfold();
    await app.set('.barS', 16);
    await app.idle();
    await shot(app, 'uprights');
    assert.equal((await params<UprightsParams>(app, 'uprights')).barS, 16);
    assert.deepEqual(await faults(app), []);
  }],
  ['carrera: every part is exported, and what you have yourself is not', async (app) => {
    const { page } = app, assert: App['assert'] = app.assert;
    await start(app);
    const exported = async (n: number) => (await app.downloads(async () => { await page.click('[data-act=pop][data-pop=export]'); await page.click('.pop [data-what=both], [data-act=export][data-what=both]'); }, n)).map((f) => f.name.replace(/^.*?(chassis|pod|guide arm|front axle bar|motor strap|axle bar)\.stl$/, '$1')).sort();
    // Each file holds one part by itself: the chassis file is not longer than the plate, and lighter than all together.
    assert.deepEqual(await exported(6), ['axle bar', 'chassis', 'front axle bar', 'guide arm', 'motor strap', 'pod'].sort());
    await app.tool('pod', 'base');
    await app.unfold();
    await page.locator('#panel input[data-path$=".own"]').check();
    await app.idle();
    assert.equal((await params<PodMountsParams>(app, 'podMounts')).slotL, 2);
    await app.tool('features', 'guide');
    await app.unfold();
    await page.locator('#panel input[data-path$=".hingeOwn"]').check();
    await app.idle();
    await page.click('[data-act=pop][data-pop=export]');
    assert.equal(await page.locator('[data-act=export][data-what=pod]').count(), 0);
    await page.keyboard.press('Escape');
    // The test piece.
    await app.tool('print', 'fitpiece');
    await page.waitForSelector('#panel [data-act=exportfitpiece]:not([disabled])');
    await shot(app, 'fit');
    const [piece] = await app.downloads(() => page.click('#panel [data-act=exportfitpiece]'), 1);
    assert.ok(/fit test piece\.stl$/.test(piece.name) && piece.bytes.length > 1000);
  }],
  ['carrera: from a body, and a bearing from the library for the front axle', async (app) => {
    const { page } = app, assert: App['assert'] = app.assert;
    await start(app);
    await app.tool('features', 'frontAxle');
    const rear = (await params<UprightsParams>(app, 'uprights')).bearing;
    await page.click('#panel [data-act=library][data-kind=bearing]');
    await page.waitForSelector('#dialog .plist .prow');
    await page.locator('#dialog .plist .prow', { hasText: 'MF63ZZ' }).click();
    await page.locator('#dialog [data-d=use]').click();
    await app.idle();
    assert.equal((await params<FrontAxleParams>(app, 'frontAxle')).bearing, 'mf63');
    assert.equal((await params<UprightsParams>(app, 'uprights')).bearing, rear, 'the rear one stays');
    // Home › Carrera 124 › From a body starts a Carrera chassis with the body on it.
    const box = (s: number[]) => { const [x, y, z] = s, v = [[0, 0, 0], [x, 0, 0], [x, y, 0], [0, y, 0], [0, 0, z], [x, 0, z], [x, y, z], [0, y, z]], f = [[0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7]]; return `solid b\n${f.map((t) => `facet normal 0 0 0\nouter loop\n${t.map((i) => `vertex ${v[i].join(' ')}`).join('\n')}\nendloop\nendfacet`).join('\n')}\nendsolid b`; };
    const file = await app.tempFile('body.stl', box([200, 80, 40]));
    await page.click('[data-act=home]');
    await page.click('[data-act=homepick][data-scale=c124]');
    app.answer(true);
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('[data-act=homebodynew]')]);
    await chooser.setFiles(file);
    await page.waitForFunction(() => !!window.slotforgeFrame.state.design.body);
    await app.idle();
    assert.equal((await app.design()).drivetrain.motor, 'cr85426');
  }],
  ['carrera: the hinged arm on another chassis, with the body posts out of its way', async (app) => {
    const { page } = app, assert: App['assert'] = app.assert;
    await app.fresh();
    await app.tool('features', 'guide');
    await app.unfold();
    await page.click('#panel [data-act=tile][data-v=arm]');
    await app.idle();
    assert.equal((await params<GuideParams>(app, 'guide')).holds, 'arm');
    assert.ok(!(await faults(app)).some((t) => /catches|separate/.test(t)));
    // A V-shaped arm that clips on, as NSR's drop arm.
    await page.click('#panel [data-act=tile][data-v=vee]');
    await page.click('#panel [data-act=tile][data-v=clips]');
    await app.idle();
    assert.ok(!(await faults(app)).some((t) => /guide arm|separate/.test(t)));
    assert.equal(await page.locator('#panel input[data-path$=".armScrewX"]').count(), 1);
    // The head, drawn: its points can be dragged in the top view.
    await page.click('#panel [data-act=tile][data-v=own]');
    await app.idle();
    const headPts = async () => (await params<GuideParams>(app, 'guide')).headPts, before = await headPts();
    await page.click('#panel [data-act=headadd]');
    await app.idle();
    assert.equal((await headPts()).length, before.length + 1);
    const spot = (await page.locator('#topview [data-drag=head][data-i="1"]').first().boundingBox())!;
    await page.mouse.move(spot.x + spot.width / 2, spot.y + spot.height / 2);
    await page.mouse.down();
    await page.mouse.move(spot.x + 12, spot.y + 14, { steps: 4 });
    await page.mouse.up();
    await app.idle();
    assert.notDeepEqual((await headPts())[1], before[1]);
    for (let i = 0; i < 3; i++) await page.click('[data-act=undo]');
    await app.idle();
    await page.click('#panel [data-act=nsrarm]');
    await app.idle();
    assert.ok((await faults(app)).some((t) => /hinge lies in the motor pod/.test(t)));
    for (let i = 0; i < 4; i++) await page.click('[data-act=undo]');
    await app.idle();
    assert.equal((await params<GuideParams>(app, 'guide')).holds, 'boss');
  }],
];
