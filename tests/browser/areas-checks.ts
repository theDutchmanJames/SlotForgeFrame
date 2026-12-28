// The plate built in areas, by hand in the app: layouts, dividing, drawing with magnets, deleting, cells, own lines and the edge.
import type { App, BrowserCheck } from './app.ts';
import type { FillParams } from '../../src/model.ts';
import type { PlateAreas } from '../../src/plate-areas.ts';

const plan = async (app: App) => ((await app.feature('fill'))!.params as FillParams).areas as PlateAreas;
// Where a place on the car is on the screen.
const spot = (app: App, x: number, y: number) => app.state(([mx, my]) => {
  // (The car's right is up in the drawing.)
  const m = document.querySelector<SVGSVGElement>('#topview')!.getScreenCTM()!, p = new DOMPoint(mx, -my).matrixTransform(m);
  return { x: p.x, y: p.y };
}, [x, y]);
const click = async (app: App, x: number, y: number) => { const p = await spot(app, x, y); await app.page.mouse.click(p.x, p.y); };
const drag = async (app: App, a: number[], b: number[]) => {
  const p = await spot(app, a[0], a[1]), q = await spot(app, b[0], b[1]);
  await app.page.mouse.move(p.x, p.y); await app.page.mouse.down();
  await app.page.mouse.move((p.x + q.x) / 2, (p.y + q.y) / 2); await app.page.mouse.move(q.x, q.y); await app.page.mouse.up();
};
// Pictures of the screens, when AREAS_SHOTS names a folder.
const shot = async (app: App, name: string) => { if (process.env.AREAS_SHOTS) await app.page.screenshot({ path: `${process.env.AREAS_SHOTS}/${name}.png` }); };
const loose = (app: App) => app.state(() => (window.slotforgeFrame.state.built as unknown as { top: { areas: { loose: unknown[] } } }).top.areas.loose.length);

export const areaChecks: BrowserCheck[] = [
  ['areas: a layout, dividing the plate, moving and deleting a dividing line', async (app) => {
    const { page } = app, assert: App['assert'] = app.assert;
    await app.tool('fill', 'fill');
    await page.click('[data-act=arlayout][data-v=ends]');
    await app.idle();
    assert.deepEqual((await plan(app)).areas.map((a) => a.fill), ['closed', 'lattice', 'closed']);
    await shot(app, 'ends');
    // The middle is chosen with a click on it, and gets honeycomb.
    await click(app, 32, 20);
    await page.click('#panel [data-act=tile][data-v=honey]');
    await app.idle();
    assert.equal((await plan(app)).areas[1].pattern, 'honey');
    // Its line is dragged back, and holds on to the axle it is measured from.
    const before = (await plan(app)).cuts[0].off, h = (await page.locator('[data-a=cut][data-i="0"]').boundingBox())!;
    await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2); await page.mouse.down(); await page.mouse.move(h.x + 40, h.y + 5, { steps: 4 }); await page.mouse.up();
    await app.idle();
    assert.ok((await plan(app)).cuts[0].off > before + 2);
    await page.click('#panel [data-act=ardivide]');
    await app.idle();
    assert.equal((await plan(app)).areas.length, 4);
    // Deleted on the drawing, in the list, and with the Delete key.
    await page.locator('[data-a=cutx][data-i="1"]').click();
    await app.idle();
    assert.equal((await plan(app)).areas.length, 3);
    await page.locator('#panel [data-act=ardel][data-k=area]').first().click();
    await app.idle();
    assert.equal((await plan(app)).areas.length, 2);
    await click(app, 60, 26);
    await page.keyboard.press('Delete');
    await app.idle();
    assert.equal((await plan(app)).areas.length, 1);
    assert.equal(await page.locator('#panel [data-act=ardel][data-k=area]').count(), 0, 'the last area stays');
    await page.keyboard.press('Control+z');
    await app.idle();
    assert.equal((await plan(app)).areas.length, 2);
    // The plain layouts are the fills Frame always had.
    await page.click('[data-act=arlayout][data-v=frame]');
    await app.idle();
    assert.equal(await plan(app), null);
  }],
  ['areas: a fully open plate, shapes and lines drawn on it, and Join them for me', async (app) => {
    const { page } = app, assert: App['assert'] = app.assert;
    await app.tool('fill', 'fill');
    await page.click('[data-act=arlayout][data-v=open]');
    await app.idle();
    assert.ok(await loose(app) > 1);
    await page.click('#drawbar [data-act=ardraw][data-v=rect]');
    await page.click('#drawbar [data-act=arfill][data-v=lattice]');
    await drag(app, [20, 6], [33, 22]);
    await app.idle();
    let p = await plan(app);
    assert.deepEqual([p.shapes.length, p.shapes[0].fill, p.shapes[0].rect, p.shapes[0].both], [1, 'lattice', true, true]);
    await shot(app, 'rect');
    // Moved as a whole, then a corner alone.
    await drag(app, [26, 14], [27, 12]);
    await app.idle();
    const moved = (await plan(app)).shapes[0].pts;
    assert.ok(Math.abs(moved[0][1] - p.shapes[0].pts[0][1] + 2) < 0.6);
    // A line from the pod's corner to the front axle mount holds on to both.
    await page.click('#drawbar [data-act=ardraw][data-v=line]');
    const m = await page.evaluate(() => [...document.querySelectorAll<SVGCircleElement>('#arghost .armag')].length);
    assert.ok(m > 15, 'the magnets show while drawing');
    const lay = (await app.design()).chassis.features.find((f) => f.type === 'frontAxle')!.params as { along: number; spread: number };
    await click(app, lay.along + 0.4, lay.spread / 2 - 0.4);
    const mid = await spot(app, 28, 2);
    await page.mouse.move(mid.x, mid.y);
    await shot(app, 'line');
    await click(app, 30, 0.3);
    await app.idle();
    await page.keyboard.press('Escape');
    p = await plan(app);
    assert.equal(p.lines.length, 1);
    assert.ok(p.lines[0].a[2], 'it holds on to the mount');
    assert.equal(p.lines[0].b[1], 0, 'and ends on the centre line');
    await page.keyboard.press('Escape');
    // A shape corner by corner.
    await page.click('#drawbar [data-act=ardraw][data-v=free]');
    await page.click('#drawbar [data-act=arfill][data-v=closed]');
    for (const q of [[-14, 6], [-6, 6], [-6, 14]]) await click(app, q[0], q[1]);
    await page.keyboard.press('Enter');
    await app.idle();
    assert.equal((await plan(app)).shapes[1].pts.length, 3);
    await page.keyboard.press('Delete');
    await app.idle();
    assert.equal((await plan(app)).shapes.length, 1);
    await page.click('#panel [data-act=areaJoin]');
    await app.idle();
    assert.equal(await loose(app), 0);
    await shot(app, 'joined');
    // The line goes along when the axle mount moves.
    const was = (await plan(app)).lines[0].a[1];
    await app.tool('features', 'frontAxle');
    await app.unfold();
    await app.set('spread', lay.spread + 2);
    await app.idle();
    assert.ok(Math.abs((await plan(app)).lines[0].a[1] - was - 1) < 0.02);
  }],
  ['areas: by hand, cells close and open, and a pattern becomes lines', async (app) => {
    const { page } = app, assert: App['assert'] = app.assert;
    await app.tool('fill', 'fill');
    await page.click('[data-act=arlayout][data-v=all]');
    await app.idle();
    await app.tool('fill', 'hand');
    const volume = () => app.state(() => window.slotforgeFrame.state.built!.chassis!.volume as number);
    const full = await volume();
    const cell = page.locator('.arcell:not(.shut)').nth(30);
    await cell.click();
    await app.idle();
    assert.equal(Object.keys((await plan(app)).areas[0].cells).length, 1);
    assert.ok(await volume() > full);
    await shot(app, 'cells');
    await page.click('#panel [data-act=arcells]');
    await app.idle();
    await page.click('#panel [data-act=arhand]');
    await app.idle();
    const h = (await plan(app)).areas[0].hand!;
    assert.ok(h.lines.length > 20);
    assert.ok(Math.abs(await volume() - full) < full * 0.05, 'the plate stays as it was');
    await shot(app, 'hand');
    // A point is dragged, a line deleted, one drawn; and back.
    const dot = page.locator('[data-a=hpt]').nth(25), b = (await dot.boundingBox())!, i = +(await dot.getAttribute('data-i'))!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.mouse.move(b.x + 14, b.y + 16, { steps: 3 }); await page.mouse.up();
    await app.idle();
    assert.notDeepEqual((await plan(app)).areas[0].hand!.pts[i], h.pts[i]);
    await page.locator('[data-a=hline]').nth(12).dispatchEvent('pointerdown', { button: 0, bubbles: true });
    await page.keyboard.press('Delete');
    await app.idle();
    const n = (await plan(app)).areas[0].hand!.lines.length;
    assert.ok(n < h.lines.length);
    await page.click('#panel [data-act=aradd]');
    await click(app, 20, 10);
    await click(app, 28, 17);
    await app.idle();
    assert.equal((await plan(app)).areas[0].hand!.lines.length, n + 1);
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
    await page.click('#panel [data-act=arback]');
    await app.idle();
    assert.equal((await plan(app)).areas[0].hand, null);
  }],
  ['areas: a part of the edge gets a width and a height of its own', async (app) => {
    const { page } = app, assert: App['assert'] = app.assert;
    await app.tool('outline', 'edge');
    await page.locator('[data-a=ept][data-i="1"]').click();
    await page.locator('[data-a=ept][data-i="4"]').click();
    await app.idle();
    let p = await plan(app);
    assert.deepEqual([p.edge[0].a, p.edge[0].b], [1, 4]);
    await app.set('edge.0.w', 4);
    await app.set('edge.0.h', 3.5);
    await app.idle();
    p = await plan(app);
    assert.deepEqual([p.edge[0].w, p.edge[0].h], [4, 3.5]);
    await shot(app, 'edge');
    await page.locator('#panel [data-act=ardel][data-k=edge]').click();
    await app.idle();
    assert.equal((await plan(app)).edge.length, 0);
  }],
  ['areas: a line from the axle mount slopes down to the plate, dragged from the side, anywhere', async (app) => {
    const { page } = app, assert: App['assert'] = app.assert;
    await app.tool('fill', 'fill');
    await page.click('[data-act=arlayout][data-v=ends]');
    await app.idle();
    await page.click('#drawbar [data-act=ardraw][data-v=line]');
    const m = await app.state(() => { const c = [...document.querySelectorAll('#arghost .armag')].map((e) => [+e.getAttribute('cx')!, +e.getAttribute('cy')!]); return c.filter((q) => q[1] > 5 && q[0] > 0.5 && q[0] < 8).sort((a, b) => b[0] - a[0] || b[1] - a[1])[0]; });
    await click(app, m[0], m[1]);
    await click(app, 24, 25);
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
    await app.idle();
    const line = async () => (await plan(app)).lines[0];
    assert.equal((await plan(app)).lines.length, 1);
    if (!(await page.locator('#panel [data-act=arrise]').count())) await page.locator('#panel [data-act=arsel][data-k=line]').first().click();
    await page.click('#panel [data-act=arrise]');
    await app.idle();
    const r = (await line()).rise!;
    assert.equal(r.under0, 0, 'level with the mount it touches');
    await page.click('#panel [data-act=tile][data-v=in]');
    await app.idle();
    assert.equal((await line()).rise!.curve, 'in');
    // Dragged lower at the start, in the side view.
    const h = (await page.locator('#panel .arside [data-rise=h0]').boundingBox())!;
    await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2); await page.mouse.down(); await page.mouse.move(h.x + 4, h.y + 20, { steps: 4 }); await page.mouse.up();
    await app.idle();
    assert.ok((await line()).rise!.under0! > 0.5);
    await shot(app, 'slope');
    if (process.env.AREAS_SHOTS) { await page.click('[data-act=view][data-view="3d"]'); await page.waitForTimeout(700); await shot(app, 'slope3d'); await page.click('[data-act=view][data-view=top]'); }
    // Points of its own, and back to one height.
    await page.click('#panel [data-act=tile][data-v=own]'); await app.idle();
    await page.click('#panel [data-act=armidadd]'); await app.idle();
    assert.equal((await line()).rise!.mid.length, 2);
    await page.locator('#panel [data-act=armiddel]').first().click(); await app.idle();
    assert.equal((await line()).rise!.mid.length, 1);
    await page.locator('#panel [data-act=arrise]').click(); await app.idle();
    assert.equal((await line()).rise ?? null, null);
  }],
  ['areas: undo while drawing lines by hand leaves nothing broken, and Join pressed twice joins once', async (app) => {
    const { page } = app, assert: App['assert'] = app.assert;
    await app.tool('fill', 'fill');
    await page.click('[data-act=arlayout][data-v=all]'); await app.idle();
    await app.tool('fill', 'hand');
    await page.click('#panel [data-act=arhand]'); await app.idle();
    await page.click('#panel [data-act=aradd]');
    await click(app, 28, 23); await click(app, 33, 21); await app.idle();
    await page.keyboard.press('Control+z'); await app.idle();
    await click(app, 38, 23); await click(app, 42, 21); await app.idle();
    const h = (await plan(app)).areas[0].hand!;
    assert.ok(h.lines.every((l) => h.pts[l[0]] && h.pts[l[1]]));
    assert.equal(await app.state(() => window.slotforgeFrame.state.error ?? null), null);
    await app.tool('fill', 'fill');
    await page.click('[data-act=arlayout][data-v=open]'); await app.idle();
    await page.locator('#panel [data-act=areaJoin]').dblclick(); await app.idle();
    const lines = (await plan(app)).lines.map((l) => JSON.stringify([l.a, l.b]));
    assert.equal(new Set(lines).size, lines.length);
  }],
];
