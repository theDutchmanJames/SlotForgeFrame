// Room for other gear sets: spare rear axle holes, or a sidewinder motor that slides in slotted bulkheads.
import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { newDesign, find, gearsFor, gearShift, gearsAtPlaces, gearPlaces, podLayout, cleanDesign, motorPlace } from '../src/model.ts';
import type { Check, Design, Layout, Point, Scale } from '../src/model.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);
// A two-part design's build, the kind that carries extras (a one-piece build has none).
type Parted = Extract<ReturnType<typeof engine.build>, { extras: unknown }>;
const fails = (r: { notes: Check[] }) => r.notes.filter((n) => !n.ok && !n.soft).map((n) => n.title);
const setUp = (scale: Scale, layout: Layout): Design => { const d = newDesign(scale); d.drivetrain.layout = layout; d.drivetrain.gear = gearsFor(d)[0]!.id; return d; };

test('a gear set is placed by how much farther apart it puts the motor and the axle', () => {
  const d = setUp('1/24', 'sidewinder'), cur = gearsFor(d)[0]!;
  assert.equal(gearShift(d, cur), 0);
  for (const g of gearsFor(d)) assert.ok(Math.abs(gearShift(d, g) - ((g.pinionD + g.gearD) - (cur.pinionD + cur.gearD)) / 2) < 1e-3);
  const i = setUp('1/24', 'inline'), c = gearsFor(i)[0]!;
  for (const g of gearsFor(i)) assert.ok(Math.abs(gearShift(i, g) - (g.gearD - c.gearD) / 2) < 1e-3, 'inline: the crown\'s radius');
});

test('spare axle holes: the same seat at each place, the pod as long as they need, and the places named', () => {
  for (const scale of ['1/32', '1/24'] as Scale[]) for (const layout of ['inline', 'sidewinder'] as Layout[]) {
    const d = setUp(scale, layout), up = find(d.pod, 'uprights')!.params, plain = engine.build(d);
    up.gearMove = 'axle'; up.offsets = [7];
    const r = engine.build(d);
    assert.deepEqual(fails(r), fails(plain), `${scale} ${layout}`);
    assert.ok(r.notes.some((n) => n.ok && n.title === 'The rear axle has 2 places for other gear sets'));
    assert.ok(podLayout(d).x1 >= d.car.wheelbase + 7, 'the pod reaches the spare hole');
    assert.ok(r.pod!.volume! > plain.pod!.volume!, 'longer uprights');
    // Places too close for a wall between them fail.
    up.offsets = [2];
    assert.ok(fails(engine.build(d)).includes('The spare axle holes run into each other'));
  }
});

test('a sliding sidewinder motor: slots across its bulkheads and a wider seat; other layouts cannot slide', () => {
  for (const scale of ['1/32', '1/24'] as Scale[]) {
    const d = setUp(scale, 'sidewinder'), up = find(d.pod, 'uprights')!.params, plain = engine.build(d), foot = podLayout(d).seatFoot;
    up.gearMove = 'motor'; up.offsets = [-1, 1.5];
    const r = engine.build(d);
    assert.deepEqual(fails(r), fails(plain), scale);
    assert.ok(r.notes.some((n) => n.ok && n.title === 'The motor slides 2.50 mm for other gear sets'));
    const xs = (f: Point[] | null | undefined) => f!.map((q) => q[0]!);
    assert.ok(Math.min(...xs(podLayout(d).seatFoot)) < Math.min(...xs(foot)) - 1.4 && Math.max(...xs(podLayout(d).seatFoot)) > Math.max(...xs(foot)) + 0.9, 'the seat reaches as far as the motor slides each way');
    assert.equal(motorPlace(d).x, motorPlace({ ...d, pod: { ...d.pod, features: d.pod.features.map((f) => (f.type === 'uprights' ? { ...f, params: { ...f.params, gearMove: 'none' } } : f)) } }).x, 'drawn where it was');
  }
  for (const layout of ['inline', 'anglewinder'] as Layout[]) {
    const d = setUp('1/24', layout), up = find(d.pod, 'uprights')!.params;
    up.gearMove = 'motor'; up.offsets = [1];
    assert.equal(gearPlaces(d), null, layout);
  }
});

test('the places list the gear sets that fit, and are kept in the file', () => {
  const d = setUp('1/24', 'anglewinder'), up = find(d.pod, 'uprights')!.params;
  const far = gearsFor(d).find((g) => gearShift(d, g) > 3);
  up.gearMove = 'axle'; up.offsets = [gearShift(d, far!)];
  const at = gearsAtPlaces(d)!;
  assert.equal(at.length, 2);
  assert.ok(at[1]!.gears.some((g) => g.id === far!.id));
  assert.ok(at[0]!.gears.some((g) => g.id === d.drivetrain.gear));
  const back = find(cleanDesign(JSON.parse(JSON.stringify(d))).pod, 'uprights')!.params;
  assert.equal(back.gearMove, 'axle');
  assert.deepEqual(back.offsets, up.offsets);
});

test('a slot with spacers: the axle at any place, however close, held by a set of spacers for each', () => {
  for (const scale of ['1/32', '1/24'] as Scale[]) for (const built of [false, true]) {
    const d = setUp(scale, 'inline'), up = find(d.pod, 'uprights')!.params;
    find(d.pod, 'base')!.params.builtIn = built;
    const plain = engine.build(d);
    up.gearMove = 'axle'; up.axleForm = 'slot'; up.offsets = [-1, 1.5];
    const r = engine.build(d) as Parted, sets = r.extras.filter((e) => /^axle spacers/.test(e.name));
    assert.deepEqual(fails(r), fails(plain), `${scale}${built ? ', built in' : ''}`);
    assert.deepEqual(sets.map((e) => e.name), ['axle spacers −1.00', 'axle spacers 0.00', 'axle spacers +1.50']);
    assert.ok(sets.every((e) => e.part === (built ? 'chassis' : 'pod')), 'exported with the part the uprights are on');
    assert.ok(r.notes.some((n) => n.ok && n.title === 'The rear axle runs in a slot, with spacers for 3 places'));
    // At the slot's ends there is only one spacer per upright; between them, two: the end sets hold less.
    assert.ok(sets[0]!.mesh.volume! > 0 && sets[1]!.mesh.volume! > 0 && sets[2]!.mesh.volume! > 0);
    // Places closer than the separate holes allow still work.
    assert.ok(!fails(r).includes('The spare axle holes run into each other'));
    up.offsets = [0.3];
    assert.ok(engine.build(d).notes.some((n) => n.soft && n.title === 'Some axle spacers are very thin'));
    up.form = 'sphere';
    assert.ok(fails(engine.build(d)).includes('A slot needs a straight seat'));
  }
});
