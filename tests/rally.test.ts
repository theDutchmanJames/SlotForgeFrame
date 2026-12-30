import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { newDesign, newOnePieceDesign, blankDesign, find, checks, cleanDesign, decodeProject, encodeProject, fileVersion, heights, beltDrive, meshCentre, gearOf, partsLayout, startDrive, moveRear, SCALES, type Check, type Design } from '../src/model.ts';
import { RALLY, newRally, blankRally, guideSeat, guideSizes, spacerFor, fitGuide, meshAlong, keepMesh, canRaise, mostClearance, bodyTop, setHeight, moveSpine, spineOf, spinePlan, spineUsual, spineLeast, spineHighest, clearWheels, type RallyStart } from '../src/rally.ts';
import { guideArm, newCarrera124 } from '../src/carrera.ts';
import type { PlateAreas } from '../src/plate-areas.ts';
import { cleanComponent } from '../src/components.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);
type Tri = { positions: ArrayLike<number>; indices: ArrayLike<number> };
const solidOf = (m: Tri) => new wasm.Manifold(new wasm.Mesh({ numProp: 3, vertProperties: Float32Array.from(m.positions as number[]), triVerts: Uint32Array.from(m.indices as number[]) }));
type Built = { print: { chassis: Tri; pod: Tri | null }; extras: { name: string; mesh: Tri }[]; notes: Check[] };
const build = (d: Design) => engine.build(d) as unknown as Built;
const faults = (d: Design, b = build(d)) => [...b.notes, ...checks(d)].filter((n) => !n.ok && !/test-fit/.test(n.title)).map((n) => n.title);
const pieces = (m: Tri) => solidOf(m).decompose().filter((q) => q.volume() > 0.05).length;
const guide = (d: Design) => find(d.chassis, 'guide')!.params, mounts = (d: Design) => find(d.chassis, 'bodyMounts')!.params;
const STARTS = Object.keys(RALLY) as RallyStart[];

test('the four starts, ready-made and blank, build without a fault and with a real belt', () => {
  for (const id of STARTS) for (const make of [newRally, blankRally]) {
    const d = make(id), b = build(d);
    assert.deepEqual(faults(d, b), [], id);
    assert.equal(beltDrive(d), true);
    assert.equal(pieces(b.print.chassis), 1);
    assert.equal(pieces(b.print.pod!), 1);
    for (const e of b.extras) assert.equal(pieces(e.mesh), 1, `${id}: ${e.name}`);
    const s = guideSeat(d)!;
    assert.ok(s.inSlot > 4 && Math.abs(s.tilt) < 0.5, `${id}: ${s.inSlot} deep, ${s.tilt} degrees`);
    assert.ok(guideSeat(d, true)!.under < s.under - 1, 'lifted off, the arm drops');
    assert.deepEqual(cleanDesign(JSON.parse(JSON.stringify(d))).car, d.car);
  }
});

test('the spacer reaches from what holds the guide to its flange on the track', () => {
  const d = newRally('r32r'), b = build(d), box = solidOf(b.extras.find((e) => e.name === 'guide spacer')!.mesh).boundingBox();
  assert.ok(Math.abs(box.max[2] - d.car.clearance) < 0.01 && Math.abs(box.min[2] - guideSizes(d).flange) < 0.06);
  assert.equal(fileVersion(d), 4);
  assert.equal(guide(decodeProject(encodeProject(d))).spacerH, guide(d).spacerH);
  // A guide fixed in the chassis takes the same part; a low car needs none.
  const e = newDesign('1/32');
  assert.equal(fileVersion(e), 1);
  assert.equal(spacerFor(e) < 0.6, true);
  e.car.clearance = 5;
  assert.ok(faults(e).some((t) => /only .* in the slot/.test(t)));
  fitGuide(e);
  assert.ok(!faults(e).some((t) => /in the slot|lifts the nose/.test(t)));
  guide(e).spacerH += 2;
  assert.ok(faults(e).some((t) => /lifts the nose/.test(t)));
});

test('what Final check says about the guide', () => {
  const d = newRally('r32r'), says = (re: RegExp) => checks(d).some((n) => !n.ok && re.test(n.title));
  guide(d).spacerH = 0;
  guide(d).hingeDrop = 6;
  assert.ok(says(/leans 5\.\d°/));
  guide(d).hingeDrop = 0;
  assert.ok(says(/only 2\.9 mm in the slot/));
  fitGuide(d);
  assert.ok(!says(/leans|in the slot/));
  d.track.slot = 6;
  assert.ok(says(/bottom of the slot/));
  Object.assign(d, { custom: { guide: { mine: cleanComponent('guide', { name: 'Mine', post: 8 }) } } });
  guide(d).guide = 'mine';
  assert.ok(says(/post is .* too short/));
  fitGuide(d);
  assert.ok(!says(/post is/), 'Fit it lowers the boss');
  // Neither an HO pin nor a one-piece chassis has such a guide.
  assert.equal(guideSeat(newOnePieceDesign()), null);
  assert.equal(checks(newDesign('1/64')).some((n) => /in the slot/.test(n.title)), false);
});

test('ordinary designs get no new faults', () => {
  for (const s of SCALES) for (const make of [newDesign, blankDesign]) assert.ok(!checks(make(s)).some((n) => !n.ok && /slot|spacer|leans|spine|high above/.test(n.title)), s);
});

test('raising the chassis: everything follows, it builds up to the highest it offers, and back is the same design', () => {
  const belt = newDesign('1/32');
  belt.drivetrain.driven = 'both';
  startDrive(belt);
  for (const from of [...STARTS.map(newRally), belt, newCarrera124(), newDesign('1/32'), newDesign('1/24')]) {
    const d = structuredClone(from), top = bodyTop(d), most = mostClearance(d), was = JSON.stringify(from), name = `${from.name} ${from.scale}`, had = faults(from);
    assert.ok(most >= from.car.clearance, `${name}: ${most}`);
    for (const clearance of [(from.car.clearance + most) / 2, most, 1]) {
      const rises = setHeight(d, from, { clearance }, true), b = build(d);
      assert.deepEqual(faults(d, b).filter((t) => !had.includes(t) && !/^Ground clearance|^The decoder|^The guide lifts the nose/.test(t)), [], `${name} at ${clearance}`);
      assert.equal(pieces(b.print.chassis), 1);
      assert.ok(Math.abs(bodyTop(d) - rises - top) < 0.02, 'the body stays, or comes up as much as it says');
    }
    setHeight(d, from, { clearance: from.car.clearance }, true);
    assert.equal(JSON.stringify(d), was, `${name}: there and back`);
  }
  assert.equal(canRaise(newOnePieceDesign()), false);
});

test('bigger tyres: the whole car goes up, a loaded body too, and back is the same design', () => {
  const from = newDesign('1/32');
  from.body = { mesh: 'x', name: 'Body', shift: 0, lift: 2, onPlate: false, turn: 0, up: 'z' } as unknown as Design['body'];
  const d = structuredClone(from);
  setHeight(d, from, { tyre: from.car.rear.tyreD + 4 }, true);
  assert.deepEqual([d.car.clearance, d.body!.lift, mounts(d).height, d.car.front.tyreD], [from.car.clearance + 2, 4, 4, from.car.front.tyreD + 4]);
  setHeight(d, from, { tyre: 5 }, true);
  assert.ok(d.car.clearance >= 0.3 && d.car.front.tyreD >= 8);
  setHeight(d, from, { tyre: from.car.rear.tyreD }, true);
  assert.equal(JSON.stringify(d), JSON.stringify(from));
  // The mounts at their lowest: the body comes up by what is left.
  const rises = setHeight(d, from, { clearance: 4.5 }, false);
  assert.deepEqual([rises, d.drivetrain.offset, d.body!.lift], [0, from.drivetrain.offset, 2], 'without the rest only the height changes');
  mounts(from).posts[0].h = 3;
  const e = structuredClone(from), up = setHeight(e, from, { clearance: 4 }, true);
  assert.deepEqual([up, mounts(e).height, mounts(e).posts[0].h, e.body!.lift], [1, 3, 2, 3], 'every mount by as much');
});

test('a tongue, a guide plate and a bent-up nose', () => {
  const d = newDesign('1/32'), says = (re: RegExp) => faults(d).some((t) => re.test(t));
  d.car.clearance = 4;
  Object.assign(guide(d), { holds: 'tongue', tongueT: 1 });
  fitGuide(d);
  assert.ok(guide(d).spacerD <= guide(d).tongueW);
  const box = () => solidOf(build(d).extras.find((e) => e.name === 'guide spacer')!.mesh).boundingBox();
  assert.ok(Math.abs(box().max[2] - 4.5) < 0.01, 'against the thinned underside');
  guide(d).spacerD = 12;
  assert.ok(says(/wider than the tongue/));
  // On a guide plate no spacer is built, and none is counted.
  guide(d).holds = 'plate';
  assert.equal(guideSeat(d)!.gap, 2.5);
  assert.ok(!build(d).extras.some((e) => e.name === 'guide spacer'));
  guide(d).holds = 'boss';
  Object.assign(find(d.chassis, 'kickfront')!, { enabled: true });
  fitGuide(d);
  assert.ok(box().max[2] > 4.05 && says(/sloping nose/));
});

test('four-wheel drive by shaft and front drive can be raised too', () => {
  for (const how of ['shaft', 'front'] as const) {
    const from = newDesign('1/32');
    if (how === 'front') from.drivetrain.driven = 'front'; else Object.assign(from.drivetrain, { driven: 'both', fourBy: 'shaft' });
    startDrive(from);
    const before = checks(from).filter((n) => !n.ok).map((n) => n.title), d = structuredClone(from);
    setHeight(d, from, { clearance: Math.min(3, mostClearance(from)) }, true);
    const after = checks(d).filter((n) => !n.ok && !n.soft).map((n) => n.title).filter((t) => !before.includes(t));
    assert.deepEqual(after, [], how);
  }
});

test('the gears stay as far apart, whatever the offset', () => {
  for (const [layout, gear] of [['sidewinder', 'si-sw-34-11'], ['anglewinder', 'si-aw-28-11']] as const) {
    const d = newDesign('1/32');
    Object.assign(d.drivetrain, { layout, gear, offset: 0 });
    d.drivetrain.centre = meshAlong(d);
    const want = meshCentre(gearOf(d), layout);
    for (const off of [-3, -1.5, 0, 0.75, 3]) {
      const was = d.drivetrain.offset;
      d.drivetrain.offset = off;
      keepMesh(d, was);
      const L = partsLayout(d), real = Math.hypot(d.car.wheelbase - L.pinion.x, heights(d).axle - heights(d).shaft);
      assert.ok(Math.abs(real - want) < 0.02, `${layout} ${off}: ${real} for ${want}`);
    }
    // Set by hand, it stays.
    d.drivetrain.centre = want + 0.5;
    d.drivetrain.offset = 0;
    keepMesh(d, 3);
    assert.equal(d.drivetrain.centre, want + 0.5);
  }
});

test('the spine: its sizes can be read back, and Final check keeps it clear', () => {
  const d = newRally('r32t'), says = (re: RegExp) => checks(d).some((n) => !n.ok && re.test(n.title)), fill = find(d.chassis, 'fill')!.params, z = spineOf(d)!;
  fill.areas = spinePlan(d, { ...z, w: z.w + 3, high: 2, thick: 2, side: 0.9 });
  assert.deepEqual(spineOf(d), { w: Math.round((z.w + 3) * 100) / 100, high: 2, thick: 2, side: 0.9 });
  // As a solid: the edges stand 2 mm above the plate, and the side plates are 0.9 mm.
  const m = solidOf(build(d).print.chassis), z0 = d.car.clearance, tall = (x: number, y: number) => { const q = m.intersect(wasm.Manifold.cube([0.6, 0.4, 60]).translate([x - 0.3, y - 0.2, -10])).boundingBox(); return q.max[2] - z0; };
  assert.ok(Math.abs(tall(19, (z.w + 3) / 2 - 1) - 3.5) < 0.02 && Math.abs(tall(30, 24) - 0.9) < 0.02);
  fill.areas = spinePlan(d, { ...z, w: spineLeast(d, z.thick) - 3 });
  assert.ok(says(/edges stand in the drop arm/));
  fill.areas = spinePlan(d, { ...z, high: spineHighest(d) + 2 });
  assert.ok(says(/edges run into the front axle/));
  // Changed by hand it is areas and lines, and no longer drawn again.
  for (const change of [(p: PlateAreas) => { p.shapes[0].name = 'Mine'; }, (p: PlateAreas) => { p.areas[0].fill = 'lattice'; }, (p: PlateAreas) => { p.border = 4; }, (p: PlateAreas) => { p.lines[0].b[0] += 3; }]) {
    fill.areas = spinePlan(d, z);
    assert.ok(spineOf(d));
    change(fill.areas);
    assert.equal(spineOf(d), null);
  }
  fill.areas = spinePlan(d, z);
  assert.deepEqual(spineOf(decodeProject(encodeProject(d))), spineOf(d), 'also from a file');
  // Another wheelbase, plate or guide: it goes along.
  const was = structuredClone(d), end = () => Math.max(...fill.areas!.shapes[0].pts.map((q) => q[0]));
  const x = end();
  d.car.wheelbase += 10;
  moveRear(d, was.car.wheelbase, d.car.wheelbase);
  find(d.chassis, 'outline')!.params.thickness = 2;
  moveSpine(d, was);
  assert.ok(Math.abs(end() - x - 10) < 0.11);
  assert.deepEqual(spineOf(d), spineOf(was));
  for (const s of ['1/32', '1/24', '1/43', '1/64'] as const) { const e = newDesign(s); find(e.chassis, 'fill')!.params.areas = spinePlan(e, spineUsual(e)); assert.equal(pieces(build(e).print.chassis), 1, s); }
});

test('the outline steps in at the wheels and nowhere else', () => {
  const d = newDesign('1/32'), pts = () => find(d.chassis, 'outline')!.params.points, was = JSON.stringify(pts());
  clearWheels(d);
  assert.ok(Math.max(...pts().map((q) => q[1])) === Math.max(...(JSON.parse(was) as number[][]).map((q) => q[1])));
  d.car.front.tyreD = d.car.rear.tyreD = 28;
  clearWheels(d);
  for (const [x, w] of [[0, d.car.front], [d.car.wheelbase, d.car.rear]] as const) for (const q of pts()) if (Math.abs(q[0] - x) < w.tyreD / 2 + 1) assert.ok(q[1] <= w.inOut - w.tyreW / 2 - 1.1);
  const once = JSON.stringify(pts());
  clearWheels(d);
  assert.equal(JSON.stringify(pts()), once, 'twice is the same as once');
});

test('what a file brings is checked, and older files open the same', () => {
  const d = newRally('r24r'), raw = JSON.parse(encodeProject(d)), g = raw.chassis.features.find((f: { type: string }) => f.type === 'guide').params;
  Object.assign(g, { spacerH: 1e9, spacerD: 'x' });
  raw.track.slot = -4;
  const q = decodeProject(JSON.stringify(raw));
  assert.deepEqual([guide(q).spacerH, guide(q).spacerD, q.track.slot], [15, 11, 0]);
  const old = JSON.parse(encodeProject(newDesign('1/32'))), og = old.chassis.features.find((f: { type: string }) => f.type === 'guide').params;
  for (const k of ['spacerH', 'spacerD']) delete og[k];
  delete old.track.slot;
  assert.deepEqual(guide(decodeProject(JSON.stringify(old))), guide(newDesign('1/32')));
  assert.throws(() => decodeProject(JSON.stringify({ ...old, version: 8 })), /newer/);
  assert.ok(guideArm(d));
});
