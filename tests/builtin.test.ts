// A motor mount built into the chassis (podless, as on metal chassis), and the front axle in bearings.
import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import type { BuiltMesh, Layout, Scale } from '../src/model.ts';
import { newDesign, newOnePieceDesign, find, gearsFor, builtIn, frontBearings, useFrontBearing, frontTubeSpread, frontStubs, heights, checks, partsLayout, balance, BEARINGS, cleanDesign, encodeProject, decodeProject } from '../src/model.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);
const podless = (scale: Scale, layout: Layout) => {
  const d = newDesign(scale);
  d.drivetrain.layout = layout;
  if (layout !== 'inline') d.drivetrain.gear = gearsFor(d)[0].id;
  find(d.pod, 'base')!.params.builtIn = true;
  return d;
};

test('built in, the chassis and its motor mount are one part, in every layout and scale', () => {
  for (const scale of ['1/32', '1/24'] as Scale[]) for (const layout of ['inline', 'sidewinder', 'anglewinder'] as Layout[]) {
    const d = podless(scale, layout), r = engine.build(d);
    assert.equal(r.pod, null, `${scale} ${layout}`);
    assert.ok(r.notes.some((n) => n.ok && n.title === 'Motor mount built in'), `${scale} ${layout}: one part`);
    // About as much plastic as the chassis and the pod were apart, less the lugs.
    find(d.pod, 'base')!.params.builtIn = false;
    const apart = engine.build(d), sum = apart.chassis && apart.pod ? volumeOf(apart.chassis) + volumeOf(apart.pod) : 0;
    assert.ok(r.volume > 0.8 * sum && r.volume < 1.1 * sum, `${scale} ${layout}: ${r.volume.toFixed(0)} against ${sum.toFixed(0)}`);
  }
});

test('the choice is kept in the file, and a split chassis is not split when built in', () => {
  const d = podless('1/24', 'anglewinder');
  assert.ok(builtIn(decodeProject(encodeProject(d))));
  assert.ok(!builtIn(cleanDesign({ ...JSON.parse(encodeProject(d)), pod: { features: [{ type: 'base', params: { builtIn: 'yes' } }] } })));
  find(d.chassis, 'split')!.enabled = true;
  const r = engine.build(d);
  assert.equal(r.split, null);
  assert.ok(r.notes.some((n) => n.title === 'Not split'));
});

test('the front axle runs in bearings: a seat from the library, a flange recess, and a check of the wall', () => {
  const d = newDesign('1/24'), fa = find(d.chassis, 'frontAxle')!.params;
  fa.mount = 'bearing';
  useFrontBearing(fa, BEARINGS.mf63);
  assert.deepEqual([fa.seat, fa.flange, fa.flangeD, fa.flangeT], [6, true, 7.2, 0.6]);
  assert.ok(frontBearings(d));
  const plain = engine.build(d);
  assert.ok(!plain.notes.some((n) => !n.ok), plain.notes.filter((n) => !n.ok).map((n) => n.title).join(', '));
  assert.equal(partsLayout(d).bushes.filter((b) => b.x === fa.along && !b.flange).length, 2, 'the bearings are drawn');
  assert.equal(partsLayout(d).bushes.filter((b) => b.x === fa.along && b.flange).length, 2, 'and their flanges');
  fa.wall = 0.3;
  assert.ok(engine.build(d).notes.some((n) => /Thin wall round the front bearings/.test(n.title)));
  // In bearings, stub axles end where their length takes them (see the BRM test below).
  fa.wall = 1.5; fa.independent = true;
  assert.equal(partsLayout(d).axles[0].inner, frontStubs(d)!.inner);
});

test('a new 1:24 design starts with the front axle in flanged 3 × 6 bearings; 1:32 with brackets', () => {
  const big = find(newDesign('1/24').chassis, 'frontAxle')!.params, small = find(newDesign('1/32').chassis, 'frontAxle')!.params;
  assert.deepEqual([big.mount, big.bearing, big.seat, big.flange, big.flangeD, big.flangeT], ['bearing', 'mf63', 6, true, 7.2, 0.6]);
  assert.equal(small.mount, 'bracket');
  const d = newDesign('1/24');
  assert.deepEqual(engine.build(d).notes.filter((n) => !n.ok && !n.soft).map((n) => n.title), []);
});

test('the front bearing uprights take every seat the rear ones do', () => {
  const d = newDesign('1/24'), fa = find(d.chassis, 'frontAxle')!.params;
  fa.mount = 'bearing';
  useFrontBearing(fa, BEARINGS[fa.bearing]);
  const vol = () => volumeOf(engine.build(d).chassis), bad = () => engine.build(d).notes.filter((n) => !n.ok).map((n) => n.title);
  const closed = vol();
  assert.deepEqual(bad(), []);
  // Snap-in and clamp holders open the top of the seat.
  for (const holder of ['snap', 'clamp'] as const) { fa.holder = holder; assert.ok(vol() < closed - 0.05, holder); assert.deepEqual(bad(), [], holder); }
  fa.holder = 'closed';
  // A lube hole, an eccentric bushing's mark, and a shoulder each take a little away; a brace adds.
  // Settings read and written by name: the front axle's params as a plain record.
  for (const [k, v] of [['lube', true], ['ecc', 0.3], ['shoulder', true]] as [string, unknown][]) { const was = (fa as unknown as Record<string, unknown>)[k]; (fa as unknown as Record<string, unknown>)[k] = v; assert.ok(Math.abs(vol() - closed) > 0.01, k); (fa as unknown as Record<string, unknown>)[k] = was; }
  fa.brace = true; assert.ok(vol() > closed, 'brace'); fa.brace = false;
  // A flange on the inside face, or on both, sunk into the upright.
  Object.assign(fa, { flange: true, flangeD: fa.seat + 1.2, flangeT: 0.6, bThick: 4 });
  for (const at of ['in', 'both'] as const) { fa.flangeAt = at; assert.ok(vol() < closed, at); assert.deepEqual(bad(), [], at); }
  assert.equal(partsLayout(d).bushes.filter((b) => b.x === fa.along && b.flange).length, 4, 'two flanges on each');
  fa.flange = false;
  // A spherical bushing in a socket, with its checks.
  Object.assign(fa, { form: 'sphere', bThick: 3, ballD: 4.8, ballW: 2.5, opening: 4.2 });
  assert.deepEqual(bad(), []);
  assert.equal(partsLayout(d).bushes.find((b) => b.x === fa.along)!.d, fa.ballD);
  fa.opening = fa.ballD;
  assert.ok(bad().includes('The front ball can fall out of its socket'));
  fa.opening = 4.2; fa.bThick = 2.5;
  assert.ok(bad().includes('The front uprights are too thin for the ball'));
  // One axle tube through both: it sets the spread.
  Object.assign(fa, { form: 'straight', bThick: 4, tube: true, tubeLen: 40, seat: 4.8 });
  assert.equal(frontTubeSpread(fa), 36);
  fa.spread = frontTubeSpread(fa);
  assert.deepEqual(bad(), []);
  assert.ok(partsLayout(d).bushes.some((b) => b.x === fa.along && b.y === 0 && Math.abs(b.w - 36) < 1e-9), 'the tube is drawn');
  // All of it is kept in a file.
  const back = find(cleanDesign(JSON.parse(JSON.stringify(d))).chassis, 'frontAxle')!.params;
  assert.deepEqual([back.tube, back.tubeLen, back.form, back.holder, back.flangeAt], [true, 40, 'straight', 'closed', 'both']);
});

test('front stub axles in bearings, with camber, as on BRM 1/24 chassis', () => {
  const d = newDesign('1/24'), fa = find(d.chassis, 'frontAxle')!.params;
  fa.mount = 'bearing';
  useFrontBearing(fa, BEARINGS[fa.bearing]);
  fa.independent = true;
  // BRM's 17.5 mm stub (S-416K) from the outside of the wheel reaches the inside of the default uprights.
  assert.equal(fa.stubLen, 17.5);
  const st = frontStubs(d), bad = () => engine.build(d).notes.filter((n) => !n.ok && !n.soft).map((n) => n.title);
  assert.equal(st!.inner, d.car.front.inOut + d.car.front.tyreW / 2 - 17.5);
  assert.ok(st!.inner <= fa.spread / 2 - fa.bThick / 2 + 1e-9);
  assert.deepEqual(bad(), []);
  const axle = partsLayout(d).axles[0];
  assert.equal(axle.inner, st!.inner, 'two stubs are drawn');
  // Camber leans each seat, and the wheel and bearing drawn with it.
  const straight = volumeOf(engine.build(d).chassis);
  fa.camber = -2;
  const leant = engine.build(d);
  assert.deepEqual(leant.notes.filter((n) => !n.ok && !n.soft).map((n) => n.title), []);
  assert.ok(Math.abs(volumeOf(leant.chassis) - straight) > 0.001, 'the seats lean');
  const parts = partsLayout(d), front = parts.wheels.filter((w) => w.x === 0);
  assert.deepEqual(front.map((w) => w.tilt), [-2, 2]);
  assert.ok(parts.bushes.filter((b) => b.x === fa.along).every((b) => Math.abs(b.tilt!) === 2));
  assert.equal(parts.axles[0].camber, -2);
  // Too short a stub stops inside the upright; too long, the two meet.
  fa.stubLen = 12;
  assert.ok(bad().includes('The front stub axles stop inside the uprights'));
  fa.stubLen = 40;
  assert.ok(bad().includes('The front stub axles meet in the middle'));
  // No axle tube with stubs, and the settings are kept in a file.
  fa.stubLen = 17.5; fa.tube = true;
  assert.ok(!partsLayout(d).bushes.some((b) => b.y === 0));
  const back = find(cleanDesign(JSON.parse(JSON.stringify(d))).chassis, 'frontAxle')!.params;
  assert.deepEqual([back.independent, back.camber, back.stubLen], [true, -2, 17.5]);
});

test('the front axle hole moves up or down in its mounts, in bearings and in brackets', () => {
  for (const scale of ['1/24', '1/32'] as Scale[]) {
    const d = newDesign(scale), fa = find(d.chassis, 'frontAxle')!.params, was = heights(d).frontAxle, vol = volumeOf(engine.build(d).chassis);
    fa.raise = 0.5;
    assert.equal(heights(d).frontAxle, was + 0.5);
    const parts = partsLayout(d);
    assert.equal(parts.axles[0].z, d.car.clearance + was + 0.5, 'the axle sits in the moved hole');
    assert.equal(parts.wheels.find((w) => w.x === 0)!.z, d.car.front.tyreD / 2 + 0.5, 'and the wheels with it');
    const built = engine.build(d);
    assert.ok(Math.abs(volumeOf(built.chassis) - vol) > 0.001, `${scale}: the mounts change`);
    const row = checks(d).find((c) => /Ground clearance at the front axle/.test(c.title));
    assert.ok(row && row.title.includes((d.car.clearance - 0.5).toFixed(2)), row?.title);
    // Up far enough, the front of the chassis drops below the rules' clearance.
    fa.raise = d.car.clearance;
    assert.equal(checks(d).find((c) => /Ground clearance at the front axle/.test(c.title))!.ok, false);
    fa.raise = -0.4;
    assert.equal(find(cleanDesign(JSON.parse(JSON.stringify(d))).chassis, 'frontAxle')!.params.raise, -0.4);
  }
});

test('the rear axle hole moves up or down in the uprights, the motor with it, in every layout', () => {
  for (const layout of ['inline', 'sidewinder', 'anglewinder'] as Layout[]) for (const own of [false, true]) {
    const d = own ? podless('1/24', layout) : newDesign('1/24');
    if (!own) { d.drivetrain.layout = layout; if (layout !== 'inline') d.drivetrain.gear = gearsFor(d)[0].id; }
    const up = find(d.pod, 'uprights')!.params, was = heights(d), bad = () => engine.build(d).notes.filter((n) => !n.ok && !n.soft).map((n) => n.title);
    const before = bad();
    up.raise = 0.4;
    const now = heights(d);
    assert.ok(Math.abs(now.axle - was.axle - 0.4) < 1e-9 && Math.abs(now.shaft - was.shaft - 0.4) < 1e-9, `${layout}: axle and shaft move together`);
    assert.deepEqual(bad(), before, `${layout}${own ? ', built in' : ''}: nothing new fails`);
    assert.equal(partsLayout(d).wheels.find((w) => w.x === d.car.wheelbase)!.z, d.car.rear.tyreD / 2 + 0.4, 'the rear wheels move with the axle');
    assert.ok(checks(d).some((c) => c.title === `Ground clearance at the rear axle ${(d.car.clearance - 0.4).toFixed(2)} mm`));
  }
  const d = newDesign();
  find(d.pod, 'uprights')!.params.raise = -0.3;
  assert.equal(find(cleanDesign(JSON.parse(JSON.stringify(d))).pod, 'uprights')!.params.raise, -0.3);
});

test('the weight and its balance work without a pod: built in, and one piece', () => {
  for (const d of [podless('1/24', 'anglewinder'), newOnePieceDesign()]) {
    const b = balance(d, engine.build(d));
    assert.ok(b.printed > 1 && b.total >= b.printed && b.share > 0 && b.share < 100, JSON.stringify(b));
  }
});

function volumeOf(mesh: BuiltMesh | null | undefined) {
  const p = mesh!.positions, t = mesh!.indices;
  let v = 0;
  for (let i = 0; i < t.length; i += 3) {
    const a = t[i] * 3, b = t[i + 1] * 3, c = t[i + 2] * 3;
    v += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) - p[a + 1] * (p[b] * p[c + 2] - p[b + 2] * p[c]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]);
  }
  return v / 6;
}
