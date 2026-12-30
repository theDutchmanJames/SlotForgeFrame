import type { App, BrowserCheck } from './app.ts';

const faults = async (app: App) => (await app.notes()).filter((n) => !n.ok && !/test-fit/.test(n.title)).map((n) => n.title);

export const raidChecks: BrowserCheck[] = [
  ['raid: a start on Home, its pages, the slider, turning the motor, undo and its files', async (app) => {
    const { page } = app, assert: App['assert'] = app.assert;
    await app.fresh();
    await page.click('[data-act=home]');
    await page.click('[data-act=homepick][data-scale=r32t]');
    await page.click('.rallypick [data-scale=raid94]');
    assert.equal(await page.locator('#home [data-act=homeblank]').count(), 0, 'only the ways that fit it');
    await page.click('#home [data-act=homenew][data-scale=raid94]');
    await app.idle();
    assert.deepEqual(await faults(app), []);
    // Its own menu takes the place of the plate's and the pod's.
    assert.equal(await page.locator('[data-act=menu][data-menu=outline]').count(), 0);
    assert.equal(await page.locator('[data-act=menu][data-menu=raid]').count(), 1);
    for (const id of ['axles', 'shocks', 'plates', 'floor', 'motor', 'belts', 'arm', 'body', 'main']) {
      await app.tool('raid', `raid-${id}`);
      assert.ok((await page.locator('#panel .sec').count()) >= 2, id);
      assert.ok(await page.locator('#panel .help-pill').count(), `${id} has help`);
    }
    // The sliders move the drawing, and the car in 3D.
    const drawn = () => page.locator('#raidbox').innerHTML(), level = await drawn();
    await page.locator('#panel [data-raid="rear.one"]').fill('1');
    assert.notEqual(await drawn(), level);
    await page.click('#panel [data-act=raid][data-do=level]');
    assert.equal(await drawn(), level);
    // Settings: another travel, and back; the motor across; blocks of your own.
    await app.tool('raid', 'raid-axles');
    await app.set('raid.rear.up', 2.5);
    await app.idle();
    assert.equal((await app.design()).raid!.rear.up, 2.5);
    await page.click('[data-act=undo]');
    await app.idle();
    assert.equal((await app.design()).raid!.rear.up, 3.5);
    await app.tool('raid', 'raid-main');
    await page.click('#panel [data-act=raid][data-do=turn][data-v=sidewinder]');
    await app.idle();
    assert.equal((await app.design()).drivetrain.layout, 'sidewinder');
    assert.deepEqual(await faults(app), []);
    await app.tool('raid', 'raid-floor');
    await page.locator('#panel [data-path="raid.blocks.auto"]').uncheck();
    await app.idle();
    assert.equal((await app.design()).raid!.blocks.at.length, 3, 'they start where Frame had them');
    await page.click('#panel [data-act=raid][data-do=addblock]');
    await app.idle();
    assert.equal((await app.design()).raid!.blocks.at.length, 4);
    // A shock that is sold sets its sizes.
    await app.tool('raid', 'raid-shocks');
    await page.locator('#panel [data-raidpick=rs]').selectOption('short');
    await app.idle();
    const rs = (await app.design()).raid!.rs;
    assert.deepEqual([rs.len, rs.travel, rs.pin], [19, 6, 2.5]);
    const files = await app.downloads(async () => { await page.click('[data-act=pop][data-pop=export]'); await page.click('[data-act=export][data-what=chassis]'); }, 5);
    assert.deepEqual(files.map((f) => f.name.replace(/^.* (chassis|right side plate|left side plate|motor bar|guide arm)\.stl$/, '$1')).sort(), ['chassis', 'guide arm', 'left side plate', 'motor bar', 'right side plate']);
  }],
  ['raid: a pod on a pivot with shocks behind it, and the belt of an older car put right', async (app) => {
    const { page } = app, assert: App['assert'] = app.assert;
    await app.fresh();
    await app.tool('experiments', 'springs');
    await page.click('#panel [data-do=springs][data-v=pivot]');
    await app.idle();
    assert.deepEqual(await faults(app), []);
    const p = (await app.feature('podSprings'))!.params as unknown as Record<string, unknown>;
    assert.deepEqual([p.spFront, p.spRear], ['pivot', 'shock']);
    assert.equal((await app.feature('kickup'))!.enabled, false, 'the tail is flat');
    const rest = await page.locator('#springbox').innerHTML();
    await page.locator('#panel [data-exp=lift]').fill('1');
    assert.notEqual(await page.locator('#springbox').innerHTML(), rest);
    await page.locator('#panel [data-exp=podshock]').selectOption('long');
    await app.idle();
    assert.equal(((await app.feature('podSprings'))!.params as unknown as Record<string, unknown>).psLen, 27);
    // Four-wheel drive with the tooth pitch of Frame 0.26: told, and put right with one click.
    await app.fresh();
    await app.tool('pod', 'drivetrain');
    await page.click('#panel [data-path="drivetrain.driven"][data-v=both]');
    await app.idle();
    assert.equal((await app.design()).drivetrain.belt.pitch, 2.032);
    await app.set('drivetrain.belt.pitch', 1.8);
    await app.idle();
    await page.click('[data-act=tool][data-tool=check]');
    assert.match(await page.locator('#panel').innerText(), /The belt has the wrong tooth pitch/);
    await page.click('#panel [data-act=wingfix][data-path="drivetrain.belt.pitch"]');
    await app.idle();
    assert.equal((await app.design()).drivetrain.belt.pitch, 2.032);
  }],
];
